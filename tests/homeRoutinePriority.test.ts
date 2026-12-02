import { expect, test } from 'vitest';
import type { AppData } from '../src/db/bootstrap';
import { createDefaultPlan, type Session } from '../src/db/schema';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { rebalancePending } from '../src/logic/rebalance';
import { createSession } from '../src/logic/session';

function fixture(installed: boolean | 'r8' = true): AppData {
  const make = (date: string, label: string, ids: string[], groups: Session['groups']): Session => ({
    ...createSession(date), mode: 'mix', format: 'ext', groups, selectedExercises: ids,
    programTitle: `Viaje · Semana con bandas · ${label}`,
  });
  const sessions = [
    { ...createSession('2026-11-30'), groups: ['espalda', 'pecho'] as Session['groups'],
      selectedExercises: ['band_row', 'band_press', 'pushup'], completed: { band_row: true, band_press: true, pushup: true } },
    { ...make('2026-12-01', 'Piernas y core', ['banded_squat_lateral_leg', 'quadruped_kickback', 'standing_calf_raise', 'hams_bridge_steps', 'dead_bug'], ['pierna', 'core']),
      completed: { banded_squat_lateral_leg: true, dead_bug: true } },
    make(installed ? '2026-12-02' : '2026-12-03', 'Pecho, hombros y tríceps', ['band_press', 'band_sh_press', 'pushup', 'lat_raise_band', 'close_band'], ['pecho', 'hombro']),
    make(installed ? '2026-12-03' : '2026-12-04', 'Espalda y bíceps', ['band_row', 'hammer_band', 'pull_apart_back', 'alt_curl_band'], ['espalda', 'bicep']),
    make(installed ? '2026-12-04' : '2026-12-06', 'Piernas y estabilidad', ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'side_plank', 'flutter_kicks'], ['pierna', 'core']),
  ];
  if (installed === 'r8') {
    const chest = sessions[2], back = sessions[3];
    sessions[2] = { ...back, date: chest.date };
    sessions[3] = { ...chest, date: back.date };
  }
  return { sessions: Object.fromEntries(sessions.map(s => [s.date, s])), custom: {},
    plan: { ...createDefaultPlan(), routineRevision: installed === 'r8' ? '2026-11-30-bandas-r8' : installed ? '2026-11-30-bandas-r7' : '2026-11-30-bandas-r5' } };
}

test.each([true, false, 'r8'] as const)('completed Monday chest and back leave shoulders and biceps on Wednesday (installed=%s)', installed => {
  const before = fixture(installed), snapshot = structuredClone(before);
  const updated = rebalancePending(applyPublishedRoutine(before, '2026-12-02'), '2026-12-02');
  expect(updated.sessions['2026-12-02'].selectedExercises).toEqual(['band_sh_press', 'hammer_band', 'lat_raise_band', 'alt_curl_band']);
  expect(updated.sessions['2026-12-03'].programTitle).toContain('Piernas y estabilidad');
  expect(updated.sessions['2026-12-04'].selectedExercises).toEqual(['band_press', 'band_row', 'pushup', 'pull_apart_back', 'close_band']);
  expect(updated.sessions['2026-11-30']).toBe(before.sessions['2026-11-30']);
  expect(updated.sessions['2026-12-01']).toBe(before.sessions['2026-12-01']);
  expect(Object.values(updated.sessions).filter(s => s.date >= '2026-12-02')).toHaveLength(3);
  expect(before).toEqual(snapshot);
  expect(applyPublishedRoutine(updated, '2026-12-02')).toBe(updated);
});

test('planned chest and a chest label do not count as performed chest', () => {
  const before = fixture();
  before.sessions['2026-11-30'].completed = { band_row: true, band_press: false, pushup: false };
  const updated = applyPublishedRoutine(before, '2026-12-02');
  expect(updated.sessions['2026-12-02']).toBe(before.sessions['2026-12-02']);
});

test('already trained biceps keep the pending order', () => {
  const before = fixture();
  before.sessions['2026-11-30'].completed.hammer_band = true;
  const updated = applyPublishedRoutine(before, '2026-12-02');
  expect(updated.sessions['2026-12-02']).toBe(before.sessions['2026-12-02']);
});

test.each(['2026-11-29', '2026-12-05'])('chest outside the completed part of this week does not change priority (%s)', date => {
  const before = fixture();
  const chest = before.sessions['2026-11-30'];
  delete before.sessions[chest.date];
  before.sessions[date] = { ...chest, date };
  const updated = applyPublishedRoutine(before, '2026-12-02');
  expect(updated.sessions['2026-12-02']).toBe(before.sessions['2026-12-02']);
});

test.each([
  { completed: { band_press: true } },
  { setLogs: { band_press: [{ reps: 5, load: null, rpe: null, done: false }] } },
  { manuallyEdited: true },
  { replacements: { band_press: 'pushup' } },
  { extras: ['heel_taps'] },
  { planner: { source: 'adaptive', week: '2026-11-30', locked: true } },
] as Partial<Session>[])('a started, pinned or manual Wednesday stays in place: %j', patch => {
  const before = fixture();
  const today = { ...before.sessions['2026-12-02'], ...patch };
  before.sessions[today.date] = today;
  const updated = applyPublishedRoutine(before, today.date);
  expect(updated.sessions[today.date]).toBe(today);
  expect(updated.sessions['2026-12-03']).toBe(before.sessions['2026-12-03']);
});

test('a manual future biceps block is not moved', () => {
  const before = fixture();
  before.sessions['2026-12-03'].manuallyEdited = true;
  const updated = applyPublishedRoutine(before, '2026-12-02');
  expect(updated.sessions['2026-12-02']).toBe(before.sessions['2026-12-02']);
  expect(updated.sessions['2026-12-03']).toBe(before.sessions['2026-12-03']);
});

test('an empty Wednesday cannot pull a future manual block out of its date', () => {
  const before = fixture(false);
  const manual = { ...before.sessions['2026-12-04'], manuallyEdited: true };
  before.sessions[manual.date] = manual;
  const updated = rebalancePending(applyPublishedRoutine(before, '2026-12-02'), '2026-12-02');
  expect(updated.sessions[manual.date]).toBe(manual);
  expect(updated.sessions['2026-11-30']).toBe(before.sessions['2026-11-30']);
  expect(updated.sessions['2026-12-01']).toBe(before.sessions['2026-12-01']);
});

test('after Wednesday shoulders and biceps, Thursday opens legs and Friday keeps the next upper block', () => {
  const updated = applyPublishedRoutine(fixture(), '2026-12-02');
  updated.sessions['2026-12-02'] = { ...updated.sessions['2026-12-02'], completed: { hammer_band: true } };
  const thursday = applyPublishedRoutine(updated, '2026-12-03');
  expect(thursday.sessions['2026-12-03'].programTitle).toContain('Piernas y estabilidad');
  expect(thursday.sessions['2026-12-04'].programTitle).toContain('Pecho, espalda y tríceps');
  expect(thursday.sessions['2026-12-02']).toBe(updated.sessions['2026-12-02']);
  expect(applyPublishedRoutine(thursday, '2026-12-03')).toBe(thursday);
});
