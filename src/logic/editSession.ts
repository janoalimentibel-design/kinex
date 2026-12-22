import { hasActivity } from './activity';
import { gymChoices, gymPool } from './gymSelection';
import { gymDay } from './gymRoutine';
import { CATALOG, FORMATS } from '../data/exercises';
import type { CatalogExercise, GroupId, Session } from '../db/schema';
import { buildExerciseList, extendedTargetGroup, isModeCompatible, type ExerciseMap } from './session';

function targetCount(session: Session, group: GroupId, sessions: Record<string, Session>, now: Date): number {
  const format = FORMATS[session.format];
  const base = group === 'core' ? 4 : format.perGroup;
  return base + (group !== 'core' && format.extraOne && session.groups.length === 2 && extendedTargetGroup(session, sessions, now) === group ? 1 : 0);
}

/** Workout controls preserve the user's choices in every muscle that remains. */
export function editSession(
  session: Session,
  patch: Partial<Session>,
  all: ExerciseMap = CATALOG,
  sessions: Record<string, Session> = {},
  now = new Date(`${session.date}T12:00:00`),
  allowAutomatic?: (exercise: CatalogExercise) => boolean,
  gymMode = false,
): Session {
  const changed = (patch.groups !== undefined && patch.groups.join(',') !== session.groups.join(','))
    || (patch.mode !== undefined && patch.mode !== session.mode)
    || (patch.format !== undefined && patch.format !== session.format)
    || (patch.extraTarget !== undefined && patch.extraTarget !== session.extraTarget);
  if (!changed) return { ...session, ...patch };
  const next: Session = {
    ...session, ...patch, programmed: undefined, programTitle: gymDay(session)?.label ?? (session.programTitle?.startsWith('Gimnasio ') ? session.programTitle : undefined), manuallyEdited: true,
    selectedExercises: undefined,
    replacements: {}, completed: session.completed, exerciseLog: session.exerciseLog,
    setLogs: session.setLogs, metrics: session.metrics, saved: session.saved,
  };
  const visible = buildExerciseList(session, all, sessions, now);
  const retained = new Set(next.groups.filter(group => session.groups.includes(group) || visible.some(entry => entry.group === group)));
  // A restricted equipment pool must be materialized even when every muscle
  // changes, so reopening cannot fall back to unrestricted gym suggestions.
  // The activity above remains independent of the new selection.
  const gym = (gymMode || session.programTitle?.startsWith('Gimnasio ')) && next.mode !== 'sinpeso';
  if (!retained.size && !allowAutomatic && !gym) return next;

  const untouched = !session.manuallyEdited && !hasActivity(session) && !session.selectedExercises &&
    !session.extras.length && !Object.keys(session.replacements).length;
  const selected = visible.filter(entry => retained.has(entry.group) &&
    (!gym || !untouched || !gymPool[entry.group] || gymChoices(entry.group, next.date, sessions).includes(entry.id)) &&
    (session.mode === next.mode || !all[entry.id] || isModeCompatible(all[entry.id], next.mode)));
  // A replaced or removed original must not return as a newly added slot.
  const excluded = new Set([
    ...visible.map(entry => entry.id), ...Object.keys(session.replacements),
    ...(session.programmed ?? []), ...session.extras,
    ...Object.keys(session.completed).filter(id => session.completed[id] === false),
  ]);
  const suggestions = buildExerciseList({
    ...next, extras: [], completed: {}, exerciseLog: undefined, setLogs: undefined, saved: false,
  }, all, sessions, new Date(`${session.date}T12:00:00`), exercise =>
    !excluded.has(exercise.id) && (allowAutomatic?.(exercise) ?? true));
  const ids: string[] = [];
  for (const group of next.groups) {
    const previous = visible.filter(entry => entry.group === group);
    const kept = selected.filter(entry => entry.group === group).map(entry => entry.id);
    ids.push(...kept);
    const additional = retained.has(group)
      ? Math.max(0, targetCount(next, group, sessions, now) - targetCount(session, group, sessions, now)) + previous.length - kept.length
      : targetCount(next, group, sessions, now);
    if (gym && gymPool[group]) {
      const options = gymChoices(group, next.date, sessions).filter(id =>
        all[id]?.group === group && !excluded.has(id) && id !== 'kneeling_cable_crunch');
      ids.push(...options.slice(0, additional));
      continue;
    }
    ids.push(...suggestions.filter(entry => entry.group === group && !ids.includes(entry.id)).slice(0, additional).map(entry => entry.id));
  }
  next.selectedExercises = [...new Set(ids)];
  next.replacements = Object.fromEntries(Object.entries(session.replacements).filter(([, to]) => next.selectedExercises!.includes(to)));
  return next;
}
