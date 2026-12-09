import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import type { AppData } from '../src/db/bootstrap';
import { createDefaultPlan, type CatalogExercise, type Session } from '../src/db/schema';
import { editSession } from '../src/logic/editSession';
import { prepareHomeTravelToday, TRAVEL_DAYS, TRAVEL_ID, TRAVEL_TITLE } from '../src/logic/routineTravel';
import { buildExerciseList, createSession } from '../src/logic/session';

const today = '2026-12-09';
const now = new Date(`${today}T12:00:00`);
const allowedIds = new Set(['band_row', 'pull_apart_back', 'curl_band', 'hammer_band']);
const allowHome = (exercise: CatalogExercise) => allowedIds.has(exercise.id);

function previousWorkout(): Session {
  return {
    ...createSession(today), groups: ['pierna', 'core'], selectedExercises: ['standing_calf_raise', 'dead_bug'],
    completed: { standing_calf_raise: true },
    setLogs: { standing_calf_raise: [{ reps: 12, load: 4, rpe: 6, done: false }] },
    exerciseLog: [{ id: 'standing_calf_raise', name: CATALOG.standing_calf_raise.name, group: 'pierna', completed: true }],
    metrics: { lumbarBefore: 0, lumbarAfter: 0, knee: 0, energy: 'media', notes: 'Synthetic recorded note' },
  };
}

test('changing every muscle freezes permitted home suggestions and retains performed data after reload', () => {
  const before = previousWorkout();
  const edited = editSession(before, { groups: ['espalda', 'bicep'] }, CATALOG, {}, now, allowHome);
  expect(edited.selectedExercises).toHaveLength(4);
  expect(edited.selectedExercises?.every(id => allowedIds.has(id))).toBe(true);
  expect(edited.completed).toBe(before.completed);
  expect(edited.setLogs).toBe(before.setLogs);
  expect(edited.exerciseLog).toBe(before.exerciseLog);
  expect(edited.metrics).toBe(before.metrics);
  expect(edited.manuallyEdited).toBe(true);
  const reopened = JSON.parse(JSON.stringify(edited)) as Session;
  expect(buildExerciseList(reopened, CATALOG, {}, new Date('2026-12-10T12:00:00')).map(entry => entry.id))
    .toEqual(edited.selectedExercises);
});

test('a home filter applies to new muscles while the retained muscle keeps its selected exercises', () => {
  const before: Session = {
    ...createSession(today), groups: ['pierna', 'core'],
    selectedExercises: ['lunge_back_assist', 'standing_calf_raise', 'dead_bug'],
  };
  const edited = editSession(before, { groups: ['pierna', 'bicep'] }, CATALOG, {}, now, allowHome);
  expect(edited.selectedExercises?.slice(0, 2)).toEqual(['lunge_back_assist', 'standing_calf_raise']);
  const added = edited.selectedExercises?.filter(id => CATALOG[id].group === 'bicep');
  expect(added).toHaveLength(2);
  expect(added?.every(id => allowedIds.has(id))).toBe(true);
  expect(edited.selectedExercises).not.toContain('dead_bug');
});

test('an empty permitted pool stays empty instead of falling back to gym exercises later', () => {
  const before = previousWorkout();
  const edited = editSession(before, { groups: ['pecho', 'tricep'] }, CATALOG, {}, now, () => false);
  expect(edited.selectedExercises).toEqual([]);
  expect(buildExerciseList(edited, CATALOG, {}, now)).toEqual([]);
  expect(edited.setLogs).toBe(before.setLogs);
});

function travelFixture(existing: Session): AppData {
  const day = TRAVEL_DAYS[2];
  const pending: Session = {
    ...createSession('2026-12-10'), groups: [...day.groups], mode: 'mix', format: 'ext',
    selectedExercises: [...day.ids], programTitle: `${TRAVEL_TITLE} · ${day.label}`,
  };
  return {
    sessions: { [existing.date]: existing, [pending.date]: pending }, custom: {},
    plan: { ...createDefaultPlan(), routineRevision: TRAVEL_ID },
  };
}

test('opening an old home plan preserves today’s manual muscle change without a title or activity', () => {
  const existing = editSession({ ...createSession(today), groups: ['pierna', 'core'] },
    { groups: ['espalda', 'bicep'] }, CATALOG, {}, now, allowHome);
  expect(existing.programTitle).toBeUndefined();
  expect(existing.completed).toEqual({});
  const before = travelFixture(existing);
  const updated = prepareHomeTravelToday(before, today);
  expect(updated.sessions[today]).toBe(existing);
  expect(updated.sessions['2026-12-10']).toBe(before.sessions['2026-12-10']);
  expect(Object.keys(updated.sessions)).toEqual(Object.keys(before.sessions));
  expect(prepareHomeTravelToday(updated, today)).toBe(updated);
});

test('an untouched automatic gym draft still yields to the due home block', () => {
  const automatic: Session = {
    ...createSession(today), groups: ['hombro', 'core'],
    programmed: ['incline_reverse_fly', 'bear_hold'], programTitle: 'Próxima semana · Hombro + Core',
  };
  const before = travelFixture(automatic);
  const updated = prepareHomeTravelToday(before, today);
  expect(updated.sessions[today].selectedExercises).toEqual(TRAVEL_DAYS[2].ids);
  expect(updated.sessions[today].selectedExercises).not.toContain('incline_reverse_fly');
  expect(updated.sessions['2026-12-10']).toBeUndefined();
});
