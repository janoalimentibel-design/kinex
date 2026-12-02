import { expect, test } from 'vitest';
import { createDefaultPlan, type Session } from '../src/db/schema';
import type { AppData } from '../src/db/bootstrap';
import { createSession } from '../src/logic/session';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { rebalancePending } from '../src/logic/rebalance';
import { TRAVEL_ID, useTravelBlockToday } from '../src/logic/routineTravel';

function fixture(): AppData {
  const make = (date: string, label: string, ids: string[], groups: Session['groups']): Session => ({
    ...createSession(date), groups, mode: 'mix', format: 'ext', selectedExercises: ids,
    programTitle: `Viaje · Semana con bandas · ${label}`,
  });
  const sessions = [
    { ...make('2026-12-01', 'Piernas y core', ['banded_squat_lateral_leg', 'single_leg_hip_thrust', 'standing_calf_raise', 'seated_band_leg_curl', 'dead_bug'], ['pierna', 'core']), completed: { single_leg_hip_thrust: true } },
    make('2026-12-03', 'Pecho, hombros y tríceps', ['band_press', 'band_sh_press', 'incline_pushup', 'lat_raise_band', 'pressdown_band'], ['pecho', 'hombro']),
    make('2026-12-04', 'Espalda y bíceps', ['supine_row_band', 'hammer_band', 'face_pull', 'supine_band_pullover', 'alt_curl_band'], ['espalda', 'bicep']),
    make('2026-12-06', 'Piernas y estabilidad', ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'pallof', 'flutter_kicks'], ['pierna', 'core']),
  ];
  return { sessions: Object.fromEntries(sessions.map(s => [s.date, s])), custom: {}, plan: { ...createDefaultPlan(), routineRevision: '2026-11-30-bandas-r5' } };
}

test('Wednesday automatically receives the next home block and the remaining blocks stay in order, without a daily button', () => {
  const before = fixture(), frozen = structuredClone(before);
  const updated = rebalancePending(applyPublishedRoutine(before, '2026-12-02'), '2026-12-02');
  expect(before).toEqual(frozen);
  expect(updated.plan.routineRevision).toBe(TRAVEL_ID);
  expect(updated.sessions['2026-12-01']).toBe(before.sessions['2026-12-01']);
  expect(updated.sessions['2026-12-02'].selectedExercises).toEqual(['band_press', 'band_sh_press', 'pushup', 'lat_raise_band', 'close_band']);
  expect(updated.sessions['2026-12-03'].selectedExercises?.[0]).toBe('band_row');
  expect(updated.sessions['2026-12-04'].selectedExercises?.[0]).toBe('lunge_back_assist');
  expect(updated.sessions['2026-12-06']).toBeUndefined();
  expect(applyPublishedRoutine(updated, '2026-12-02')).toBe(updated);
});

test('an automatic bench workout on Wednesday is replaced by the fixed home block, not opened on Thursday', () => {
  const before = fixture();
  before.sessions['2026-12-02'] = { ...createSession('2026-12-02'), groups: ['hombro', 'core'], programmed: ['incline_reverse_fly', 'bear_hold'], programTitle: 'Próxima semana · Hombro + Core' };
  const updated = applyPublishedRoutine(before, '2026-12-02');
  expect(updated.sessions['2026-12-02'].date).toBe('2026-12-02');
  expect(updated.sessions['2026-12-02'].selectedExercises).not.toContain('incline_reverse_fly');
  expect(updated.sessions['2026-12-02'].selectedExercises).toContain('band_press');
});

test('the fixed routine removes only empty generated extra days and keeps manual selections and records', () => {
  const before = fixture();
  before.sessions['2026-12-05'] = { ...createSession('2026-12-05'), groups: ['pecho', 'tricep'], programmed: ['pushup', 'kickback_band'], programTitle: 'Próxima semana · Pecho + Tríceps' };
  const manual = { ...createSession('2026-12-07'), selectedExercises: ['pushup'], manuallyEdited: true };
  before.sessions[manual.date] = manual;
  const updated = applyPublishedRoutine(before, '2026-12-02');
  expect(updated.sessions['2026-12-05']).toBeUndefined();
  expect(updated.sessions[manual.date]).toBe(manual);
});

test('kettlebell work and its partial series survive while the untouched glute and hamstring slots get home exercises', () => {
  const before = fixture();
  const today = { ...createSession('2026-12-02'), groups: ['pierna', 'core'] as Session['groups'], mode: 'mix' as const, format: 'ext' as const,
    selectedExercises: ['kettlebell_sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'seated_band_leg_curl'], manuallyEdited: true,
    programTitle: 'Viaje · Semana con bandas · Piernas y core', replacements: { sit_to_stand: 'kettlebell_sit_to_stand' },
    completed: { kettlebell_sit_to_stand: true }, setLogs: { kettlebell_sit_to_stand: [{ reps: 8, load: 8, rpe: 6, done: false }] },
  };
  before.sessions[today.date] = today;
  const updated = applyPublishedRoutine(before, today.date).sessions[today.date];
  expect(updated.selectedExercises).toEqual(['kettlebell_sit_to_stand', 'quadruped_kickback', 'standing_calf_raise', 'hams_bridge_steps']);
  expect(updated.completed).toBe(today.completed);
  expect(updated.setLogs).toBe(today.setLogs);
  expect(updated.replacements).toBe(today.replacements);
});

test('recorded Wednesday and past sessions cannot be rewritten or silently switched to a future day', () => {
  const before = fixture();
  const recorded = { ...createSession('2026-12-02'), groups: ['hombro'] as Session['groups'], selectedExercises: ['incline_reverse_fly'], setLogs: { incline_reverse_fly: [{ reps: 5, load: 2, rpe: null, done: false }] } };
  before.sessions[recorded.date] = recorded;
  const updated = applyPublishedRoutine(before, recorded.date);
  expect(updated.sessions[recorded.date]).toBe(recorded);
  expect(useTravelBlockToday(updated, recorded.date)).toBe(updated);
  expect(updated.sessions['2026-12-01']).toBe(before.sessions['2026-12-01']);
});
