import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import type { AppData } from '../src/db/bootstrap';
import { createDefaultPlan, emptyTrainingProfile } from '../src/db/schema';
import { createSession, buildExerciseList } from '../src/logic/session';
import { editExercise } from '../src/logic/exerciseEdits';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { TRAVEL_DAYS, TRAVEL_START, travelPrescription } from '../src/logic/routineTravel';

function fixture(): AppData {
  return { sessions: {}, custom: {}, plan: createDefaultPlan(), profile: emptyTrainingProfile() };
}

test('explicit loading schedules bands and allows one persistent gym addition per main day', () => {
  const before = fixture();
  expect(applyPublishedRoutine(before, TRAVEL_START)).toBe(before);
  const loaded = applyPublishedRoutine(before, '2026-11-28', true);
  expect(applyPublishedRoutine(loaded, TRAVEL_START, true)).toBe(loaded);
  for (const day of TRAVEL_DAYS) {
    const base = loaded.sessions[day.date];
    expect(buildExerciseList(base, CATALOG, loaded.sessions).map(entry => entry.id)).toEqual(day.ids);
    if (!day.gym) continue;
    const addition = { type: 'add', id: day.gym } as const;
    const gym = editExercise(base, addition, CATALOG, loaded.sessions);
    expect(gym.programTitle).toEqual(base.programTitle);
    expect(buildExerciseList(gym, CATALOG, loaded.sessions).map(entry => entry.id)).toEqual([...day.ids, day.gym]);
    expect(travelPrescription(day.date, day.gym)?.sets).toBe('2');
    expect(editExercise(gym, addition, CATALOG, loaded.sessions)).toBe(gym);
  }
});

test('loading skips earlier days and preserves an unfinished session with personal selections', () => {
  const before = fixture();
  const session = { ...createSession('2026-12-04'), selectedExercises: ['bird_dog'] };
  before.sessions[session.date] = session;
  const loaded = applyPublishedRoutine(before, '2026-12-02', true);
  expect(loaded.sessions[TRAVEL_START]).toBeUndefined();
  expect(loaded.sessions[session.date]).toBe(session);
});
