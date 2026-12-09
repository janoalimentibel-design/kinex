import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { createDefaultPlan, type CatalogExercise, type Session } from '../src/db/schema';
import { createSession } from '../src/logic/session';
import { editExercise } from '../src/logic/exerciseEdits';
import { applyHomeRoutine, homePrescription } from '../src/logic/homeRoutine';
import { estimateWorkoutDuration } from '../src/logic/workoutDuration';

function synthetic(id: string, overrides: Partial<CatalogExercise> = {}): CatalogExercise {
  return { ...CATALOG.pushup, id, name: `Synthetic ${id}`, sets: '3', reps: '10', rest: '60s', ...overrides };
}

function selected(ids: string[]): Session {
  return { ...createSession('2026-12-09'), groups: ['pecho'], selectedExercises: ids };
}

test('three ten-rep sets count execution and two rests, without a rest after the final set', () => {
  const exercise = synthetic('bilateral');
  const session = selected([exercise.id]), snapshot = structuredClone(session);
  const timing = estimateWorkoutDuration(session, { [exercise.id]: exercise }, {});
  expect(timing).toMatchObject({ warmupSeconds: 300, workMinSeconds: 90, workMaxSeconds: 90, restSeconds: 120, transitionSeconds: 0, minSeconds: 510, maxSeconds: 510 });
  expect(timing?.label).not.toBe('≈30–35 min');
  expect(session).toEqual(snapshot);
});

test('repetitions per side double execution exactly once and preserve the same inter-set rest count', () => {
  const exercise = synthetic('unilateral', { reps: '8–12 c/lado' });
  const timing = estimateWorkoutDuration(selected([exercise.id]), { [exercise.id]: exercise }, {});
  expect(timing).toMatchObject({ workMinSeconds: 144, workMaxSeconds: 216, restSeconds: 120, transitionSeconds: 0, minSeconds: 564, maxSeconds: 636 });
});

test('adding and removing an exercise recalculates work, internal rests and one combined recovery/setup window', () => {
  const first = synthetic('first'), second = synthetic('second');
  const all = { first, second };
  const initial = selected(['first']);
  const added = editExercise(initial, { type: 'add', id: 'second' }, all, {});
  expect(estimateWorkoutDuration(added, all, {})).toMatchObject({ warmupSeconds: 300, workMinSeconds: 180, workMaxSeconds: 180, restSeconds: 240, transitionSeconds: 60, minSeconds: 780, maxSeconds: 780 });
  const removed = editExercise(added, { type: 'remove', id: 'first' }, all, {});
  expect(estimateWorkoutDuration(removed, all, {})).toMatchObject({ workMinSeconds: 90, restSeconds: 120, transitionSeconds: 0, minSeconds: 510, maxSeconds: 510 });
});

test('timed holds per side are seconds, not repetitions multiplied by the general tempo', () => {
  const exercise = synthetic('timed', { sets: '2', reps: '20s c/lado' });
  expect(estimateWorkoutDuration(selected([exercise.id]), { [exercise.id]: exercise }, {})).toMatchObject({ workMinSeconds: 80, workMaxSeconds: 80, restSeconds: 60, transitionSeconds: 0, minSeconds: 440, maxSeconds: 440 });
});

test('an explicitly empty workout has no invented duration', () => {
  expect(estimateWorkoutDuration(selected([]), CATALOG, {})).toBeNull();
});

test.each([
  ['dead_bug', 144, 192, 120, 564, 612],
  ['hams_bridge_steps', 96, 150, 150, 546, 600],
  ['banded_squat_lateral_leg', 144, 180, 150, 594, 630],
] as const)('%s uses the home prescription and complete movement cycles rather than generic catalog tempo', (id, workMin, workMax, rests, totalMin, totalMax) => {
  const delivered = applyHomeRoutine({ sessions: {}, custom: {}, plan: createDefaultPlan() }, '2026-12-09');
  const base = Object.values(delivered.sessions).find(session => homePrescription(session, id))!;
  const onlyThis = { ...base, selectedExercises: [id] };
  expect(estimateWorkoutDuration(onlyThis, CATALOG, delivered.sessions)).toMatchObject({
    workMinSeconds: workMin, workMaxSeconds: workMax, restSeconds: rests,
    transitionSeconds: 0, minSeconds: totalMin, maxSeconds: totalMax,
  });
});

test('a walkout without a defined cycle duration returns no estimate instead of counting three seconds per round trip', () => {
  const session = { ...selected(['hams_bridge_steps']), groups: ['pierna'] as Session['groups'] };
  expect(estimateWorkoutDuration(session, CATALOG, {})).toBeNull();
});

test.each([
  ['2026-12-09', 1860, 2016, '≈31–34 min'],
  ['2026-12-10', 1890, 2070, '≈31–35 min'],
  ['2026-12-12', 1860, 1998, '≈31–34 min'],
  ['2026-12-13', 1836, 2010, '≈30–34 min'],
  ['2026-12-15', 1878, 2013, '≈31–34 min'],
] as const)('the %s block label follows its actual prescribed work and rests', (date, minSeconds, maxSeconds, label) => {
  const delivered = applyHomeRoutine({ sessions: {}, custom: {}, plan: createDefaultPlan() }, '2026-12-09');
  const timing = estimateWorkoutDuration(delivered.sessions[date], CATALOG, delivered.sessions)!;
  expect(timing).toMatchObject({ minSeconds, maxSeconds, label, warmupSeconds: 300, transitionSeconds: 240 });
  expect(timing.minSeconds).toBe(timing.warmupSeconds + timing.workMinSeconds + timing.restSeconds + timing.transitionSeconds);
  expect(timing.maxSeconds).toBe(timing.warmupSeconds + timing.workMaxSeconds + timing.restMaxSeconds + timing.transitionSeconds);
});
