import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import type { AppData } from '../src/db/bootstrap';
import { createDefaultPlan, emptyTrainingProfile } from '../src/db/schema';
import { createSession, buildExerciseList } from '../src/logic/session';
import { editExercise } from '../src/logic/exerciseEdits';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { TRAVEL_DAYS, TRAVEL_START, rollTravelSessions, travelDayFor, travelPrescription, useTravelBlockToday } from '../src/logic/routineTravel';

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
    expect(travelPrescription(gym, day.gym)?.sets).toBe('2');
    expect(editExercise(gym, addition, CATALOG, loaded.sessions)).toBe(gym);
  }
});

test('late loading keeps all five sessions and preserves personal selections', () => {
  const before = fixture();
  const session = { ...createSession('2026-12-04'), selectedExercises: ['bird_dog'] };
  before.sessions[session.date] = session;
  const loaded = applyPublishedRoutine(before, '2026-12-02', true);
  expect(loaded.sessions[TRAVEL_START]).toBeUndefined();
  expect(loaded.sessions[session.date]).toBe(session);
  expect(Object.values(loaded.sessions).filter(travelDayFor)).toHaveLength(5);
});

test('missed sessions move in order around recorded dates, with exercises and prescriptions', () => {
  const loaded = applyPublishedRoutine(fixture(), '2026-11-28', true);
  const first = loaded.sessions[TRAVEL_START];
  const firstWithGym = editExercise(first, { type: 'add', id: 'chest_supported_db_row' }, CATALOG, loaded.sessions);
  loaded.sessions[TRAVEL_START] = firstWithGym;
  const recorded = { ...loaded.sessions['2026-12-04'], saved: true };
  loaded.sessions[recorded.date] = recorded;

  const shifted = rollTravelSessions(loaded, '2026-12-03');
  expect(shifted.sessions[TRAVEL_START]).toBeUndefined();
  expect(shifted.sessions['2026-12-03']).toEqual({ ...firstWithGym, date: '2026-12-03' });
  expect(travelPrescription(shifted.sessions['2026-12-03'], 'band_row')?.sets).toBe('3');
  expect(shifted.sessions['2026-12-04']).toBe(recorded);
  expect(travelDayFor(shifted.sessions['2026-12-05'])).toBe(TRAVEL_DAYS[1]);
  expect(travelDayFor(shifted.sessions['2026-12-06'])).toBe(TRAVEL_DAYS[2]);
  expect(travelDayFor(shifted.sessions['2026-12-07'])).toBe(TRAVEL_DAYS[4]);
  expect(rollTravelSessions(shifted, '2026-12-03')).toBe(shifted);
});

test('upgrades an installed previous week while preserving a started session', () => {
  const before = fixture();
  before.plan.routineRevision = '2026-11-30-bandas-r1';
  const previous = (date: string, title: string) => ({
    ...createSession(date), programTitle: `Viaje · Semana con bandas · ${title}`, selectedExercises: ['band_row'],
  });
  const started = { ...previous(TRAVEL_START, 'Lunes · Remo, pecho y core'), completed: { band_row: true } };
  before.sessions[started.date] = started;
  before.sessions['2026-12-02'] = previous('2026-12-02', 'Miércoles · Piernas, hombros y core');

  const upgraded = applyPublishedRoutine(before, '2026-12-01');
  expect(upgraded.sessions[started.date]).toBe(started);
  expect(upgraded.sessions['2026-12-02']).toBeUndefined();
  expect(Object.values(upgraded.sessions).filter(travelDayFor)).toHaveLength(4);
});

test('new band exercises update intact sessions on their actual dates while preserving work in progress', () => {
  const before = applyPublishedRoutine(fixture(), '2026-11-28', true);
  before.plan.routineRevision = '2026-11-30-bandas-r2';
  const legs = before.sessions['2026-12-01'];
  const back = before.sessions['2026-12-04'];
  const shiftedLegs = {
    ...legs, date: '2026-12-02',
    selectedExercises: legs.selectedExercises?.map(id => id === 'seated_band_leg_curl' ? 'tke' : id),
  };
  const startedBack = {
    ...back, selectedExercises: back.selectedExercises?.map(id => id === 'supine_band_pullover' ? 'pull_apart_back' : id),
    setLogs: { supine_row_band: [{ reps: 12, load: null, rpe: null, done: false }] },
  };
  delete before.sessions[legs.date];
  before.sessions[shiftedLegs.date] = shiftedLegs;
  before.sessions[startedBack.date] = startedBack;

  const updated = applyPublishedRoutine(before, '2026-11-28');
  expect(updated.sessions[shiftedLegs.date].selectedExercises).toContain('seated_band_leg_curl');
  expect(updated.sessions[shiftedLegs.date].selectedExercises).not.toContain('tke');
  expect(updated.sessions[startedBack.date]).toBe(startedBack);
  expect(applyPublishedRoutine(updated, '2026-11-28')).toBe(updated);
});

function generatedMachineDay(date: string) {
  return {
    ...createSession(date), groups: ['pierna', 'core'] as const,
    programTitle: 'Próxima semana · Piernas + Core',
    programmed: ['leg_ext', 'dead_bug'],
  };
}

test('an untouched auto-generated machine draft cannot block loading travel bands', () => {
  const before = fixture();
  const date = '2026-12-01';
  const draft = generatedMachineDay(date);
  before.sessions[date] = { ...draft, groups: [...draft.groups] };
  const loaded = applyPublishedRoutine(before, '2026-11-28', true);
  expect(loaded.sessions[date].selectedExercises).toContain('seated_band_leg_curl');
  expect(loaded.sessions[date].selectedExercises).not.toContain('leg_ext');
});

test('recovers a displaced travel block but respects started automatic sessions', () => {
  const before = applyPublishedRoutine(fixture(), '2026-11-28', true);
  const tuesday = '2026-12-01';
  const wednesday = '2026-12-02';
  before.sessions[wednesday] = { ...before.sessions[tuesday], date: wednesday };
  const auto = generatedMachineDay(tuesday);
  const draft = { ...auto, groups: [...auto.groups] };
  before.sessions[tuesday] = draft;
  const repaired = applyPublishedRoutine(before, '2026-11-28');
  expect(repaired.sessions[tuesday].selectedExercises).toContain('seated_band_leg_curl');
  expect(repaired.sessions[wednesday]).toBeUndefined();
  expect(applyPublishedRoutine(repaired, '2026-11-28')).toBe(repaired);

  const started = { ...draft, setLogs: { leg_ext: [{ reps: 10, load: 15, rpe: null, done: false }] } };
  before.sessions[tuesday] = started;
  const preserved = applyPublishedRoutine(before, '2026-11-28');
  expect(preserved.sessions[tuesday]).toBe(started);
  expect(preserved.sessions[wednesday].selectedExercises).toContain('seated_band_leg_curl');
});

test('the Today shortcut can pull forward a due travel block over a manual draft with no records', () => {
  const before = fixture();
  const draft = { ...createSession(TRAVEL_START), selectedExercises: ['dumbbell_curl', 'dumbbell_row'], manuallyEdited: true };
  before.sessions[TRAVEL_START] = draft;
  const loaded = applyPublishedRoutine(before, TRAVEL_START, true);
  expect(loaded.sessions[TRAVEL_START]).toBe(draft);
  const recovered = useTravelBlockToday(loaded, TRAVEL_START);
  expect(recovered.sessions[TRAVEL_START].selectedExercises).toEqual(TRAVEL_DAYS[0].ids);
  expect(Object.values(recovered.sessions).filter(session => travelDayFor(session) === TRAVEL_DAYS[0])).toHaveLength(1);
  const recorded = { ...loaded, sessions: {
    ...loaded.sessions,
    [TRAVEL_START]: { ...draft, setLogs: { dumbbell_curl: [{ reps: 8, load: 5, rpe: null, done: false }] } },
  } };
  expect(useTravelBlockToday(recorded, TRAVEL_START)).toBe(recorded);
});

test('the kettlebell is an opt-in swap and takes the planned sets of the base exercise', () => {
  const loaded = applyPublishedRoutine(fixture(), TRAVEL_START, true);
  for (const day of TRAVEL_DAYS.slice(0, 2)) {
    const session = loaded.sessions[day.date];
    const home = day.home!;
    expect(session.selectedExercises).not.toContain(home.kettlebell);
    const changed = editExercise(session, { type: 'replace', id: home.base, replacement: home.kettlebell }, CATALOG, loaded.sessions);
    expect(changed.selectedExercises).toContain(home.kettlebell);
    expect(changed.selectedExercises).not.toContain(home.base);
    expect(travelPrescription(changed, home.kettlebell)?.sets).toBe('3');
  }
});

test('the loaded Monday becomes a back and chest block without changing a recorded day', () => {
  const before = applyPublishedRoutine(fixture(), TRAVEL_START, true);
  const previous = {
    ...before.sessions[TRAVEL_START],
    programTitle: 'Viaje · Semana con bandas · Remo, pecho y core',
    selectedExercises: ['supported_kettlebell_row', 'band_press', 'curl_band', 'pallof', 'pull_apart_back'],
    manuallyEdited: true,
  };
  before.sessions[TRAVEL_START] = previous;
  before.plan.routineRevision = '2026-11-30-bandas-r3';
  const updated = applyPublishedRoutine(before, TRAVEL_START);
  expect(updated.sessions[TRAVEL_START].selectedExercises).toEqual([
    'supported_kettlebell_row', 'band_press', 'pull_apart_back', 'incline_pushup',
  ]);
  const recorded = { ...previous, completed: { curl_band: true } };
  before.sessions[TRAVEL_START] = recorded;
  expect(applyPublishedRoutine(before, TRAVEL_START).sessions[TRAVEL_START]).toBe(recorded);
});
