import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { createDefaultPlan, emptyTrainingProfile } from '../src/db/schema';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { estimateWorkoutDuration } from '../src/logic/workoutDuration';
import { editExercise } from '../src/logic/exerciseEdits';
import { createSession } from '../src/logic/session';
import { gymDay } from '../src/logic/gymRoutine';

const empty = { sessions: {}, custom: {}, plan: createDefaultPlan(), profile: emptyTrainingProfile() };
test('preview both gym days, preserve the prescription after additions and roll only untouched work', () => {
  const data = applyPublishedRoutine(empty,'2026-12-17');
  const a = data.sessions['2026-12-18'], b = data.sessions['2026-12-19'];
  for (const s of [a,b]) {
    expect(s.selectedExercises).toHaveLength(6);
    const duration = estimateWorkoutDuration(s,CATALOG)!;
    expect(duration.minSeconds).toBeGreaterThanOrEqual(29*60);
    expect(duration.maxSeconds).toBeLessThanOrEqual(36*60);
  }
  const edited = editExercise(a,{type:'add',id:'dumbbell_curl'},CATALOG,data.sessions);
  expect(gymDay(edited)).toBe(gymDay(a));
  data.sessions[a.date] = edited;
  const moved = applyPublishedRoutine(data,'2026-12-21');
  expect(moved.sessions[a.date]).toBe(edited);
  expect(gymDay(moved.sessions['2026-12-21'])).toBe(gymDay(b));
});
test('skip a manual day and keep both sessions in order after a missed visit', () => {
  const manual = {...createSession('2026-12-18'), manuallyEdited:true};
  const data = applyPublishedRoutine({...empty,sessions:{[manual.date]:manual}},manual.date);
  expect(data.sessions[manual.date]).toBe(manual);
  const moved = applyPublishedRoutine(data,'2026-12-20');
  expect(moved.sessions['2026-12-20'].programTitle).toContain('Gimnasio A');
  expect(moved.sessions['2026-12-21'].programTitle).toContain('Gimnasio B');
});
