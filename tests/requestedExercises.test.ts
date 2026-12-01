import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { automaticInGym, RETIRED_EXERCISES } from '../src/data/gym';
import { buildExerciseList, createSession, isoDate } from '../src/logic/session';
import { editExercise } from '../src/logic/exerciseEdits';
import type { GroupId, Mode, Session } from '../src/db/schema';

const requested = [
  'single_leg_hip_thrust', 'hams_bridge_steps', 'quadruped_kickback',
  'flutter_kicks', 'side_kick_through', 'split_stance_deadlift',
  'banded_squat_lateral_leg', 'alt_tuck_ups', 'bumper_dead_bug',
] as const;

const automaticRequested = [
  'single_leg_hip_thrust', 'hams_bridge_steps', 'quadruped_kickback',
  'flutter_kicks', 'split_stance_deadlift', 'banded_squat_lateral_leg',
] as const;

test.each(requested)('%s can be added manually without replacing a pinned exercise', id => {
  const exercise = CATALOG[id];
  expect(exercise).toBeDefined();
  expect(RETIRED_EXERCISES.has(id)).toBe(false);
  const initial: Session = {
    ...createSession('2026-12-01'), groups: ['pierna', 'core'],
    programmed: ['glute_bridge', 'dead_bug'], selectedExercises: ['glute_bridge', 'dead_bug'],
    completed: { glute_bridge: true }, setLogs: { glute_bridge: [{ reps: 10, load: 0, rpe: 6, done: true }] },
  };
  const added = editExercise(initial, { type: 'add', id }, CATALOG, {}, new Date('2026-12-01T12:00:00'));
  expect(buildExerciseList(added, CATALOG, {}).map(entry => entry.id)).toEqual(['glute_bridge', 'dead_bug', id]);
  expect(added.completed).toEqual(initial.completed);
  expect(added.setLogs).toEqual(initial.setLogs);
  expect(initial.selectedExercises).toEqual(['glute_bridge', 'dead_bug']);
});

// Exercise the real catalog, date rotation, completed history and mode filter.
// A new option must actually reach a suggested session, not just pass a flag.
test.each(['mix', 'sinpeso', 'peso'] as Mode[])('%s rotates every compatible requested nonadvanced option into future suggestions', mode => {
  const eligible = automaticRequested.filter(id => {
    const exercise = CATALOG[id];
    expect(automaticInGym(id), `${id} must remain available to suggestions`).toBe(true);
    expect(exercise.level).not.toBe('Avanzado');
    return mode === 'mix' || exercise.modes.includes(mode);
  });
  expect(eligible.length).toBeGreaterThan(0);
  const seen = new Set<string>();
  const history: Record<string, Session> = {};
  for (let day = 0; day < 112; day++) {
    const now = new Date('2027-01-04T12:00:00');
    now.setDate(now.getDate() + day * 2);
    const date = isoDate(now);
    const session: Session = { ...createSession(date), groups: ['pierna', 'core'], format: 'long', mode };
    const entries = buildExerciseList(session, CATALOG, history, now);
    for (const { id } of entries) {
      seen.add(id);
      expect(mode === 'mix' || CATALOG[id].modes.includes(mode), `${id}: incompatible with ${mode}`).toBe(true);
      if (CATALOG[id].level === 'Avanzado') expect(id).toBe('hanging_leg_raise');
    }
    history[date] = {
      ...session, selectedExercises: entries.map(entry => entry.id),
      completed: Object.fromEntries(entries.map(entry => [entry.id, true])), saved: true,
    };
    if (eligible.every(id => seen.has(id))) break;
  }
  for (const id of eligible) expect(seen.has(id), `${id} never appeared in ${mode} suggestions`).toBe(true);
});

test.each(['side_kick_through', 'alt_tuck_ups', 'bumper_dead_bug'])('%s remains a manual advanced option in every training mode', id => {
  expect(CATALOG[id].level).toBe('Avanzado');
  for (const mode of ['mix', 'sinpeso', 'peso'] as const) for (let day = 1; day <= 28; day++) {
    const date = `2027-02-${String(day).padStart(2, '0')}`;
    const session: Session = { ...createSession(date), groups: ['core'], mode };
    const ids = buildExerciseList(session, CATALOG, {}, new Date(`${date}T12:00:00`)).map(entry => entry.id);
    expect(ids).not.toContain(id);
  }
});

test('new options respect a suggestion filter and never replace an explicit routine', () => {
  const session: Session = { ...createSession('2026-12-03'), groups: ['pierna', 'core'] as GroupId[], format: 'long' };
  const filtered = buildExerciseList(session, CATALOG, {}, new Date('2026-12-03T12:00:00'), exercise => !requested.includes(exercise.id as typeof requested[number]));
  for (const { id } of filtered) expect(requested).not.toContain(id);
  const pinned = { ...session, programmed: ['glute_bridge', 'dead_bug'] };
  expect(buildExerciseList(pinned, CATALOG, {}).map(entry => entry.id)).toEqual(['glute_bridge', 'dead_bug']);
});
