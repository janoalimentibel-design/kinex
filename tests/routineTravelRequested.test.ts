import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { toAppData, toExportData, type AppData } from '../src/db/bootstrap';
import { parseBackup, serializeBackup } from '../src/db/backup';
import { createDefaultPlan, emptyTrainingProfile, type Session } from '../src/db/schema';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { rebalancePending } from '../src/logic/rebalance';
import { buildExerciseList, createSession } from '../src/logic/session';
import { editExercise } from '../src/logic/exerciseEdits';
import { TRAVEL_DAYS, TRAVEL_ID, canRestoreBandBase, travelDayFor, travelExerciseVariants, travelPrescription } from '../src/logic/routineTravel';

const oldA = ['sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'seated_band_leg_curl', 'dead_bug'];
const oldB = ['lunge_back_assist', 'glute_bridge', 'standing_calf_raise', 'pallof', 'bird_dog'];
const newA = ['banded_squat_lateral_leg', 'quadruped_kickback', 'standing_calf_raise', 'hams_bridge_steps', 'dead_bug'];
const newB = ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'side_plank', 'flutter_kicks'];

function oldSession(date: string, label: string, ids: string[], groups: Session['groups']): Session {
  return {
    ...createSession(date), mode: 'mix', format: 'ext', groups,
    programTitle: `Viaje · Semana con bandas · ${label}`, selectedExercises: [...ids],
  };
}

// Literal installed r4 content: do not derive this fixture from the new plan.
function installedR4(): AppData {
  const sessions = [
    oldSession('2026-11-30', 'Espalda y pecho', ['band_row', 'band_press', 'pull_apart_back', 'incline_pushup'], ['espalda', 'pecho']),
    oldSession('2026-12-01', 'Piernas y core', oldA, ['pierna', 'core']),
    oldSession('2026-12-03', 'Pecho, hombros y tríceps', ['band_press', 'band_sh_press', 'incline_pushup', 'lat_raise_band', 'pressdown_band'], ['pecho', 'hombro']),
    oldSession('2026-12-04', 'Espalda y bíceps', ['supine_row_band', 'hammer_band', 'face_pull', 'supine_band_pullover', 'alt_curl_band'], ['espalda', 'bicep']),
    oldSession('2026-12-06', 'Piernas y estabilidad', oldB, ['pierna', 'core']),
  ];
  return {
    sessions: Object.fromEntries(sessions.map(session => [session.date, session])), custom: {}, profile: emptyTrainingProfile(),
    plan: { ...createDefaultPlan(), routineRevision: '2026-11-30-bandas-r4', reviewedWeek: '2026-11-30', week: '30 nov – 6 dic' },
  };
}

test('r4 already selected lists upgrade only the two intact leg/core days and survive repeated startup and backup', () => {
  const before = installedR4(), snapshot = structuredClone(before);
  const updated = applyPublishedRoutine(before, '2026-12-01');
  expect(before).toEqual(snapshot);
  expect(updated.plan.routineRevision).toBe(TRAVEL_ID);
  expect(updated.sessions['2026-12-01'].selectedExercises).toEqual(newA);
  expect(updated.sessions['2026-12-06'].selectedExercises).toEqual(newB);
  expect(updated.sessions['2026-11-30']).toBe(before.sessions['2026-11-30']);
  expect(updated.sessions['2026-12-04'].selectedExercises).toEqual(['band_row', 'hammer_band', 'pull_apart_back', 'alt_curl_band']);
  expect(updated.sessions['2026-12-03'].selectedExercises).toEqual(before.sessions['2026-12-03'].selectedExercises?.map(id => id === 'incline_pushup' ? 'pushup' : id === 'pressdown_band' ? 'close_band' : id));
  expect(Object.keys(updated.sessions)).toEqual(Object.keys(before.sessions));
  expect(updated.custom).toBe(before.custom);
  expect(updated.profile).toBe(before.profile);
  expect(applyPublishedRoutine(updated, '2026-12-01')).toBe(updated);
  expect(applyPublishedRoutine(updated, '2026-12-01', true)).toBe(updated);
  const restored = toAppData(parseBackup(serializeBackup(toExportData(updated))).data);
  expect(restored).toEqual(updated);
  expect(applyPublishedRoutine(restored, '2026-12-01')).toBe(restored);
});

test('the update follows an untouched block to its actual shifted date, without manufacturing a Tuesday', () => {
  const before = installedR4();
  const shifted = { ...before.sessions['2026-12-01'], date: '2026-12-02' };
  delete before.sessions['2026-12-01'];
  before.sessions[shifted.date] = shifted;
  before.sessions['2026-11-30'] = { ...before.sessions['2026-11-30'], saved: true };
  const updated = applyPublishedRoutine(before, '2026-12-01');
  expect(updated.sessions['2026-12-01'].selectedExercises).toEqual(newA);
  expect(updated.sessions[shifted.date]?.programTitle).not.toBe(shifted.programTitle);
  expect(Object.values(updated.sessions).filter(session => travelDayFor(session)?.label === 'Piernas y core')).toHaveLength(1);
});

test.each([
  { saved: true }, { manuallyEdited: true }, { completed: { dead_bug: true } }, { completed: { dead_bug: false } },
  { setLogs: { dead_bug: [{ reps: 6, load: null, rpe: null, done: false }] } },
  { exerciseLog: [{ id: 'dead_bug', name: 'Synthetic chosen exercise', group: 'core', completed: false }] },
  { metrics: { lumbarBefore: 0, lumbarAfter: 0, knee: 0, energy: 'media', notes: 'Synthetic' } },
  { checkin: { lumbar: 0, knee: 0, energy: 'media', timeMinutes: 30 } },
  { planner: { source: 'adaptive', week: '2026-11-30', locked: true } },
  { replacements: { dead_bug: 'heel_taps' } }, { extras: ['heel_taps'] },
  { programmed: ['dead_bug'] }, { trainingCalories: 0 }, { gymMinutes: 0 },
  { selectedExercises: [] }, { selectedExercises: [...oldA].reverse() },
] as Partial<Session>[])('r5 preserves a prior record or manual choice exactly: %j', patch => {
  const before = installedR4();
  const existing = { ...before.sessions['2026-12-01'], ...patch };
  before.sessions[existing.date] = existing;
  const updated = applyPublishedRoutine(before, '2026-12-01');
  const actual = updated.sessions[existing.date];
  expect({ ...actual, selectedExercises: existing.selectedExercises }).toEqual(existing);
  for (const [id, sets] of Object.entries(existing.setLogs ?? {})) expect(actual.setLogs?.[id]).toEqual(sets);
  expect(actual.completed).toEqual(existing.completed);
  expect(updated.sessions['2026-12-06'].selectedExercises).toEqual(newB);
});

test('recorded past blocks and their original doses remain readable while the later unstarted block updates', () => {
  const before = installedR4();
  const past = { ...before.sessions['2026-12-01'], saved: true, completed: { glute_bridge: true } };
  before.sessions[past.date] = past;
  const updated = applyPublishedRoutine(before, '2026-12-02');
  expect(updated.sessions[past.date]).toBe(past);
  expect(travelPrescription(past, 'sit_to_stand')).toMatchObject({ sets: '3', reps: '8–12', rest: '75–90s' });
  expect(travelPrescription(past, 'glute_bridge')).toMatchObject({ sets: '3', reps: '10–15', rest: '75–90s' });
  expect(travelPrescription(past, 'dead_bug')).toMatchObject({ sets: '2', reps: '6–8 c/lado', rest: '45–60s' });
  const recordedB = { ...before.sessions['2026-12-06'], completed: { bird_dog: true } };
  before.sessions[recordedB.date] = recordedB;
  const protectedB = applyPublishedRoutine(before, '2026-12-01');
  expect(protectedB.sessions[recordedB.date].completed).toBe(recordedB.completed);
  expect(protectedB.sessions[recordedB.date].selectedExercises).toContain('bird_dog');
  expect(travelPrescription(recordedB, 'bird_dog')).toMatchObject({ sets: '2', reps: '6–8 c/lado', rest: '45–60s' });
  expect(travelPrescription(recordedB, 'glute_bridge')?.sets).toBe('3');
});

test('a missed newly loaded block rolls in order around completed dates and remains stable on the next startup', () => {
  const before = applyPublishedRoutine(installedR4(), '2026-12-01');
  before.sessions['2026-11-30'] = { ...before.sessions['2026-11-30'], saved: true };
  const recorded = { ...before.sessions['2026-12-04'], saved: true, gymMinutes: 25 };
  before.sessions[recorded.date] = recorded;
  const updated = rebalancePending(applyPublishedRoutine(before, '2026-12-03'), '2026-12-03');
  expect(updated.sessions['2026-12-01']).toBeUndefined();
  expect(updated.sessions['2026-12-03'].selectedExercises).toEqual(newA);
  expect(updated.sessions['2026-12-04']).toBe(recorded);
  expect(travelDayFor(updated.sessions['2026-12-05'])?.label).toBe('Pecho, hombros y tríceps');
  expect(updated.sessions['2026-12-06'].selectedExercises).toEqual(newB);
  expect(travelPrescription(updated.sessions['2026-12-03'], 'single_leg_hip_thrust')?.sets).toBe('3');
  expect(rebalancePending(applyPublishedRoutine(updated, '2026-12-03'), '2026-12-03')).toBe(updated);
});

test('r4 kettlebell and gym selections remain complete and retain their planned dose', () => {
  const before = installedR4();
  const session = before.sessions['2026-12-01'];
  const swapped = editExercise(session, { type: 'replace', id: 'sit_to_stand', replacement: 'kettlebell_sit_to_stand' }, CATALOG, before.sessions);
  const chosen = editExercise(swapped, { type: 'add', id: 'leg_press_incline' }, CATALOG, before.sessions);
  before.sessions[chosen.date] = chosen;
  const updated = applyPublishedRoutine(before, '2026-12-01');
  expect(updated.sessions[chosen.date].selectedExercises).toEqual(['kettlebell_sit_to_stand', 'quadruped_kickback', 'standing_calf_raise', 'hams_bridge_steps', 'dead_bug', 'leg_press_incline']);
  expect(updated.sessions[chosen.date].replacements).toBe(chosen.replacements);
  expect(chosen.selectedExercises).toEqual(['kettlebell_sit_to_stand', ...oldA.slice(1), 'leg_press_incline']);
  expect(travelPrescription(chosen, 'kettlebell_sit_to_stand')?.sets).toBe('3');
  expect(travelPrescription(chosen, 'leg_press_incline')?.sets).toBe('2');
});

test('normal plan loading includes the new bases and offers the nine requested options without auto-selecting advanced ones', () => {
  const empty: AppData = { sessions: {}, custom: {}, plan: createDefaultPlan(), profile: emptyTrainingProfile() };
  const loaded = applyPublishedRoutine(empty, '2026-11-28', true);
  expect(Object.values(loaded.sessions).filter(travelDayFor)).toHaveLength(5);
  expect(loaded.sessions['2026-12-01'].selectedExercises).toEqual(newA);
  expect(loaded.sessions['2026-12-06'].selectedExercises).toEqual(newB);
  expect(TRAVEL_DAYS[1].ids).toEqual(newA);
  expect(TRAVEL_DAYS[4].ids).toEqual(newB);
  const available = new Set<string>();
  for (const date of ['2026-12-01', '2026-12-06']) {
    const session = loaded.sessions[date];
    const entries = buildExerciseList(session, CATALOG, loaded.sessions);
    expect(entries).toHaveLength(5);
    for (const { id } of entries) {
      available.add(id);
      expect(CATALOG[id].level).not.toBe('Avanzado');
      for (const variant of travelExerciseVariants(session, id)) {
        available.add(variant.id);
        const changed = editExercise(session, { type: 'replace', id, replacement: variant.id }, CATALOG, loaded.sessions);
        expect(buildExerciseList(changed, CATALOG, loaded.sessions)).toHaveLength(5);
        expect(travelPrescription(changed, variant.id)).toBeDefined();
        expect(canRestoreBandBase(changed)).toBe(false);
      }
    }
  }
  for (const id of ['single_leg_hip_thrust', 'hams_bridge_steps', 'quadruped_kickback', 'flutter_kicks', 'side_kick_through', 'split_stance_deadlift', 'banded_squat_lateral_leg', 'bumper_dead_bug', 'alt_tuck_ups']) expect(available, `${id}: missing from the bases and variants`).toContain(id);
});
