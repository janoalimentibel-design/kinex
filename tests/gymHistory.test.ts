import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { createDefaultPlan, emptyTrainingProfile } from '../src/db/schema';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { rebalancePending } from '../src/logic/rebalance';
import { createSession } from '../src/logic/session';
import { useGymSuggestion } from '../src/logic/gymRoutine';

const mon='2026-12-21', tue='2026-12-22', wed='2026-12-23';
const empty = { sessions: {}, custom: {}, plan: createDefaultPlan(), profile: emptyTrainingProfile() };
test('first Tuesday load with a partial Monday workout starts at legs, not Monday', () => {
  const monday = {...createSession(mon), completed:{bench_press:true, lateral_raise_db:true}};
  const data = applyPublishedRoutine({...empty,sessions:{[mon]:monday}},tue);
  expect(data.sessions[mon]).toBe(monday);
  expect(data.sessions[tue].groups).toEqual(['pierna','core']);
  expect(data.sessions[wed].groups).toEqual(['espalda','bicep','hombro']);
  for (const s of [data.sessions[tue],data.sessions[wed]]) {
    expect(s.selectedExercises).toHaveLength(8);
    for (const id of s.selectedExercises!) {
      expect(CATALOG[id].modes).toContain('peso');
      expect(CATALOG[id].name).not.toMatch(/banda/i);
    }
  }
});
test('repair a stale duplicate and react to a changed workout without erasing manual work', () => {
  const data = applyPublishedRoutine(empty,mon);
  const a = data.sessions[mon], b = data.sessions[tue];
  data.sessions[tue] = {...b, mode:'mix', groups:a.groups, selectedExercises:a.selectedExercises};
  a.completed = {bench_press:true,dumbbell_shoulder_press:true};
  const updated = applyPublishedRoutine(data,tue);
  expect(updated.sessions[tue].groups).toEqual(['pierna','core']);
  updated.sessions[tue].setLogs = {lat_pulldown_chest:[{reps:8,load:10,rpe:7,done:true}]};
  const revised = rebalancePending(updated,tue,tue);
  expect(revised.sessions[wed].groups).not.toContain('espalda');
  expect(revised.sessions[wed].selectedExercises).not.toContain('lat_pulldown_chest');
  const manual = {...data.sessions[tue],manuallyEdited:true};
  data.sessions[tue] = manual;
  expect(applyPublishedRoutine(data,tue).sessions[tue]).toBe(manual);
  expect(useGymSuggestion(manual,data,tue).groups).toEqual(['pierna','core']);
  const started = {...manual,completed:{bench_press:true}};
  expect(useGymSuggestion(started,data,tue)).toBe(started);
});
