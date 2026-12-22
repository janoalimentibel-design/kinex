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

test('Wednesday covers pending legs even when Monday used alternatives outside the planned block', () => {
  const monday = { ...createSession(mon), completed: { dumbbell_row: true, dumbbell_curl: true, bumper_dead_bug: true } };
  const tuesday = { ...createSession(tue), completed: { bench_press: true } };
  const data = applyPublishedRoutine({ ...empty, sessions: { [mon]: monday, [tue]: tuesday } }, wed);
  const next = data.sessions[wed];
  expect(next.groups).toContain('pierna');
  expect(next.selectedExercises!.filter(id => CATALOG[id].group === 'pierna').length).toBeGreaterThanOrEqual(4);
  expect(next.selectedExercises).not.toContain('bumper_dead_bug');
  expect(next.selectedExercises).not.toContain('bench_press');
  expect(data.sessions[mon]).toBe(monday);
  expect(data.sessions[tue]).toBe(tuesday);
});

test('a weekly core exercise recorded in sets is not repeated when legs become the pending block', () => {
  const monday = { ...createSession(mon), setLogs: { bumper_dead_bug: [{ reps: 8, load: 5, rpe: 7, done: true }] } };
  const tuesday = { ...createSession(tue), completed: { bench_press: true, dumbbell_shoulder_press: true, straight_bar_pressdown: true } };
  const data = applyPublishedRoutine({ ...empty, sessions: { [mon]: monday, [tue]: tuesday } }, wed);
  expect(data.sessions[wed].groups).toContain('pierna');
  expect(data.sessions[wed].selectedExercises).not.toContain('bumper_dead_bug');
  const again = applyPublishedRoutine(data, wed);
  expect(again.sessions[wed]).toEqual(data.sessions[wed]);
  expect(again.sessions[mon]).toBe(monday);
});

test('Wednesday refresh preserves a manual choice, check, unfinished set and locked plan', () => {
  const data = applyPublishedRoutine(empty, mon);
  const suggestion = data.sessions[wed];
  for (const patch of [
    { manuallyEdited: true },
    { completed: { incline_db_curl: true } },
    { setLogs: { incline_db_curl: [{ reps: 6, load: 4, rpe: null, done: false }] } },
    { planner: { source: 'adaptive' as const, week: mon, locked: true } },
  ]) {
    const kept = { ...suggestion, ...patch };
    const next = applyPublishedRoutine({ ...data, sessions: { ...data.sessions, [wed]: kept } }, tue);
    expect(next.sessions[wed]).toBe(kept);
  }
});

test.each(['bench_leg_extension', 'leg_ext'])('Wednesday retains legs without repeating Monday extension (%s) after Tuesday pull', (extension) => {
  const monday = { ...createSession(mon), completed: { [extension]: true, incline_bench_press: true, lateral_raise_db: true, straight_bar_pressdown: true } };
  const tuesday = { ...createSession(tue), completed: { lat_pulldown_chest: true, incline_db_curl: true, bumper_dead_bug: true } };
  const initial = applyPublishedRoutine(empty, mon);
  initial.sessions[mon] = monday;
  initial.sessions[tue] = tuesday;
  const preview = applyPublishedRoutine(initial, tue);
  const next = preview.sessions[wed];
  expect(next.groups).toContain('pierna');
  const repeated = ['bench_leg_extension', 'leg_ext', 'incline_bench_press', 'lateral_raise_db', 'straight_bar_pressdown', 'lat_pulldown_chest', 'incline_db_curl', 'bumper_dead_bug'];
  expect(next.selectedExercises!.filter(id => repeated.includes(id))).toEqual([]);
  const tomorrow = applyPublishedRoutine(preview, wed);
  expect(tomorrow.sessions[wed].selectedExercises).toEqual(next.selectedExercises);
  expect(tomorrow.sessions[mon]).toBe(monday);
  expect(tomorrow.sessions[tue]).toBe(tuesday);
});

test('missing Tuesday rolls its leg block to Wednesday without losing Monday records or reusing its exercise', () => {
  const data = applyPublishedRoutine(empty, mon);
  const monday = { ...data.sessions[mon], completed: { incline_bench_press: true, bench_leg_extension: true } };
  data.sessions[mon] = monday;
  const next = applyPublishedRoutine(data, wed);
  expect(next.sessions[wed].groups).toContain('pierna');
  expect(next.sessions[wed].selectedExercises).not.toContain('bench_leg_extension');
  expect(next.sessions[wed].selectedExercises).not.toContain('incline_bench_press');
  expect(next.sessions[mon]).toBe(monday);
  expect(next.sessions['2026-12-24'].programTitle).toContain('Gimnasio C');
});

test('first Wednesday upgrade carries the earlier gym block that is still pending', () => {
  const old = applyPublishedRoutine(empty, '2026-12-17');
  const monday = { ...old.sessions['2026-12-18'], date: mon,
    completed: { incline_bench_press: true, bench_leg_extension: true } };
  const tuesday = { ...old.sessions['2026-12-19'], date: tue };
  const next = applyPublishedRoutine({ ...old, sessions: { [mon]: monday, [tue]: tuesday } }, wed);
  expect(next.sessions[wed].groups).toContain('pierna');
  expect(next.sessions[wed].selectedExercises).not.toContain('bench_leg_extension');
  expect(next.sessions[wed].selectedExercises).not.toContain('incline_bench_press');
  expect(next.sessions[mon]).toBe(monday);
  expect(next.sessions['2026-12-24'].programTitle).toContain('Gimnasio C');
});
