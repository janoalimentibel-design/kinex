import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { toAppData, toExportData, type AppData } from '../src/db/bootstrap';
import { parseBackup, serializeBackup } from '../src/db/backup';
import { createDefaultPlan, emptyTrainingProfile, type Session } from '../src/db/schema';
import { hasActivity } from '../src/logic/activity';
import { applyHomeRoutine, HOME_ROUTINE_ID, homeRoutineDay, homePrescription, isHomeRoutine } from '../src/logic/homeRoutine';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { rebalancePending } from '../src/logic/rebalance';
import { buildExerciseList, createSession } from '../src/logic/session';

const expectedDates = ['2026-12-09', '2026-12-10', '2026-12-12', '2026-12-13', '2026-12-15'];

function legacyFixture(): AppData {
  const recorded: Session = {
    ...createSession('2026-12-04'), groups: ['hombro', 'bicep'], saved: true,
    selectedExercises: ['band_sh_press', 'hammer_band'],
    completed: { band_sh_press: true, hammer_band: true },
    setLogs: { band_sh_press: [{ reps: 10, load: null, rpe: 7, done: true }] },
    exerciseLog: [
      { id: 'band_sh_press', name: 'Synthetic recorded press', group: 'hombro', completed: true },
      { id: 'hammer_band', name: 'Synthetic recorded curl', group: 'bicep', completed: true },
    ],
    gymMinutes: 22,
  };
  const monday: Session = {
    ...createSession('2026-12-07'), groups: ['pierna', 'core'],
    programTitle: 'Viaje · Semana con bandas · Piernas y estabilidad',
    selectedExercises: ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'side_plank', 'flutter_kicks'],
  };
  const tuesday: Session = {
    ...createSession('2026-12-08'), groups: ['pecho', 'espalda'],
    programTitle: 'Viaje · Semana con bandas · Pecho, espalda y tríceps',
    selectedExercises: ['band_press', 'band_row', 'pushup', 'pull_apart_back', 'close_band'],
  };
  return {
    sessions: { [recorded.date]: recorded, [monday.date]: monday, [tuesday.date]: tuesday }, custom: {},
    profile: { ...emptyTrainingProfile(), equipment: 'Synthetic equipment entry' },
    plan: { ...createDefaultPlan(), routineRevision: '2026-11-30-bandas-r9' },
  };
}

function homeSessions(data: AppData): Session[] {
  return Object.values(data.sessions).filter(session => Boolean(homeRoutineDay(session))).sort((a, b) => a.date.localeCompare(b.date));
}

test('the December 9 delivery starts five new blocks without treating missed Monday and Tuesday as completed work', () => {
  const before = legacyFixture(), snapshot = structuredClone(before);
  const delivered = applyHomeRoutine(before, '2026-12-09');
  expect(before).toEqual(snapshot);
  expect(HOME_ROUTINE_ID).toBe('2026-12-09-casa-r1');
  expect(delivered.plan.routineRevision).toBe(HOME_ROUTINE_ID);
  expect(isHomeRoutine(delivered)).toBe(true);
  expect(homeSessions(delivered).map(session => session.date)).toEqual(expectedDates);
  for (const [date, session] of Object.entries(before.sessions)) expect(delivered.sessions[date]).toBe(session);
  expect(hasActivity(delivered.sessions['2026-12-07'])).toBe(false);
  expect(hasActivity(delivered.sessions['2026-12-08'])).toBe(false);
  for (const session of homeSessions(delivered)) {
    expect(hasActivity(session)).toBe(false);
    expect(session.completed).toEqual({});
    expect(session.saved).toBe(false);
    expect(session.programTitle).not.toContain('Viaje');
  }
  expect(delivered.custom).toBe(before.custom);
  expect(delivered.profile).toBe(before.profile);
  expect(applyHomeRoutine(delivered, '2026-12-09')).toBe(delivered);
});

test('normal published-routine startup and backup reload keep the December dates and all recorded history', () => {
  const before = legacyFixture();
  const delivered = rebalancePending(applyPublishedRoutine(before, '2026-12-09'), '2026-12-09');
  expect(homeSessions(delivered).map(session => session.date)).toEqual(expectedDates);
  expect(delivered.sessions['2026-12-04']).toBe(before.sessions['2026-12-04']);
  const restored = toAppData(parseBackup(serializeBackup(toExportData(delivered))).data);
  expect(restored).toEqual(delivered);
  expect(rebalancePending(applyPublishedRoutine(restored, '2026-12-09'), '2026-12-09')).toBe(restored);
});

test('all seven strength groups are covered within the first four blocks with direct shoulder work in C and no repeated default IDs', () => {
  const delivered = applyHomeRoutine(legacyFixture(), '2026-12-09');
  const sessions = homeSessions(delivered);
  const entries = sessions.map(session => buildExerciseList(session, CATALOG, delivered.sessions));
  expect(new Set(entries.slice(0, 4).flat().map(entry => CATALOG[entry.id].group))).toEqual(new Set(['pierna', 'core', 'espalda', 'pecho', 'hombro', 'bicep', 'tricep']));
  expect(entries[2].some(entry => CATALOG[entry.id].group === 'hombro')).toBe(true);
  const ids = entries.flat().map(entry => entry.id);
  expect(new Set(ids).size).toBe(ids.length);
  const calfDays = entries.filter(day => day.some(entry => /calf|gemelos/.test(entry.id)));
  expect(calfDays).toHaveLength(1);
  for (const [index, day] of entries.entries()) {
    expect(day.length).toBeGreaterThan(0);
    for (const { id } of day) {
      expect(CATALOG[id].level, `${id}: advanced default`).not.toBe('Avanzado');
      expect(homePrescription(sessions[index], id), `${id}: missing prescription`).toBeDefined();
    }
  }
});

test.each([
  { saved: true }, { manuallyEdited: true }, { selectedExercises: [] },
  { selectedExercises: ['pushup'], programTitle: 'Synthetic personal routine' },
  { completed: { pushup: true } }, { completed: { pushup: false } },
  { setLogs: { pushup: [{ reps: 5, load: null, rpe: null, done: false }] } },
  { planner: { source: 'adaptive', week: '2026-12-07', locked: true } },
  { checkin: { lumbar: 0, knee: 0, energy: 'media', timeMinutes: 30 } },
] as Partial<Session>[])('a current personal choice or record survives delivery: %j', patch => {
  const before = legacyFixture();
  const personal = { ...createSession('2026-12-09'), ...patch };
  before.sessions[personal.date] = personal;
  const delivered = applyHomeRoutine(before, personal.date);
  expect(delivered.sessions[personal.date]).toBe(personal);
  expect(homeSessions(delivered)).toHaveLength(5);
  expect(homeSessions(delivered)[0].date > personal.date).toBe(true);
});

test('an untouched machine draft is replaced by the home block and cannot push the new day to tomorrow', () => {
  const before = legacyFixture();
  before.sessions['2026-12-09'] = {
    ...createSession('2026-12-09'), groups: ['pierna', 'hombro'],
    programmed: ['leg_ext', 'dumbbell_shoulder_press'],
    programTitle: 'Próxima semana · Piernas + Hombro',
  };
  const delivered = applyHomeRoutine(before, '2026-12-09');
  expect(homeRoutineDay(delivered.sessions['2026-12-09'])).toBeDefined();
  expect(buildExerciseList(delivered.sessions['2026-12-09'], CATALOG, delivered.sessions).map(entry => entry.id)).not.toContain('leg_ext');
  expect(homeSessions(delivered).map(session => session.date)).toEqual(expectedDates);
});

test('a manual current day shifts the entire new sequence without compressing its recovery intervals', () => {
  const before = legacyFixture();
  const personal = { ...createSession('2026-12-09'), manuallyEdited: true, selectedExercises: ['pushup'] };
  before.sessions[personal.date] = personal;
  const delivered = applyHomeRoutine(before, personal.date);
  expect(delivered.sessions[personal.date]).toBe(personal);
  expect(homeSessions(delivered).map(s => s.date)).toEqual(['2026-12-10', '2026-12-11', '2026-12-13', '2026-12-14', '2026-12-16']);
  expect(delivered.plan.week).toBe('Desde el 10 dic');
});

test('a missed new block moves once in order and never turns the missed session into completed history', () => {
  const delivered = applyHomeRoutine(legacyFixture(), '2026-12-09');
  const sequence = homeSessions(delivered).map(session => session.programTitle);
  const moved = applyHomeRoutine(delivered, '2026-12-10');
  expect(homeSessions(moved).map(session => session.programTitle)).toEqual(sequence);
  expect(homeSessions(moved).map(session => session.date)).toEqual(['2026-12-10', '2026-12-11', '2026-12-13', '2026-12-14', '2026-12-16']);
  expect(moved.sessions['2026-12-09']).toBeUndefined();
  expect(homeSessions(moved).every(session => !hasActivity(session))).toBe(true);
  expect(new Set(homeSessions(moved).map(session => session.date)).size).toBe(5);
  expect(applyHomeRoutine(moved, '2026-12-10')).toBe(moved);
});

test('completed calf work earlier in the same week replaces only the untouched calf slot and preserves manual or partial days', () => {
  const before = legacyFixture();
  const completed: Session = { ...createSession('2026-12-08'), groups: ['pierna'], selectedExercises: ['standing_calf_raise'], completed: { standing_calf_raise: true } };
  before.sessions[completed.date] = completed;
  const delivered = applyHomeRoutine(before, '2026-12-09');
  const legDay = homeSessions(delivered).find(session => homeRoutineDay(session)?.label === 'Piernas y estabilidad')!;
  expect(legDay.selectedExercises).toContain('glute_bridge');
  expect(legDay.selectedExercises).not.toContain('standing_calf_raise');
  expect(delivered.sessions[completed.date]).toBe(completed);
  expect(homePrescription(legDay, 'glute_bridge')).toMatchObject({ sets: '3', reps: '12–15', rest: '60s' });
  expect(applyHomeRoutine(delivered, '2026-12-09')).toBe(delivered);

  for (const patch of [
    { manuallyEdited: true },
    { setLogs: { standing_calf_raise: [{ reps: 12, load: null, rpe: null, done: false }] } },
  ] as Partial<Session>[]) {
    const intact = applyHomeRoutine(legacyFixture(), '2026-12-09');
    const day = homeSessions(intact).find(session => homeRoutineDay(session)?.label === 'Piernas y estabilidad')!;
    const protectedLegs = { ...day, ...patch };
    intact.sessions[day.date] = protectedLegs;
    intact.sessions[completed.date] = completed;
    expect(applyHomeRoutine(intact, '2026-12-09').sessions[day.date]).toBe(protectedLegs);
  }
});

test('a selected but unperformed calf exercise is not counted as weekly coverage', () => {
  const before = legacyFixture();
  const missed: Session = { ...createSession('2026-12-08'), groups: ['pierna'], selectedExercises: ['standing_calf_raise'], completed: { standing_calf_raise: false } };
  before.sessions[missed.date] = missed;
  const delivered = applyHomeRoutine(before, '2026-12-09');
  const legDay = homeSessions(delivered).find(session => homeRoutineDay(session)?.label === 'Piernas y estabilidad')!;
  expect(legDay.selectedExercises).toContain('standing_calf_raise');
  expect(legDay.selectedExercises).not.toContain('glute_bridge');
  expect(hasActivity(delivered.sessions[missed.date])).toBe(false);
  expect(delivered.sessions[missed.date]).toBe(missed);
});

test('blank/default plans receive the current home routine, while earlier dates and newer revisions are untouched', () => {
  const blank: AppData = { sessions: {}, custom: {}, plan: createDefaultPlan() };
  expect(homeSessions(applyHomeRoutine(blank, '2026-12-09')).map(session => session.date)).toEqual(expectedDates);
  expect(applyHomeRoutine(blank, '2026-12-08')).toBe(blank);
  for (const revision of ['2026-12-09-casa-r2', '2026-12-10-casa-r1']) {
    const newer = { ...blank, plan: { ...blank.plan, routineRevision: revision } };
    expect(applyHomeRoutine(newer, '2026-12-09')).toBe(newer);
  }
});

test('the full published-routine dispatcher cannot apply older repairs to a newer home revision', () => {
  const data = legacyFixture();
  data.plan = { ...data.plan, routineRevision: '2026-12-09-casa-r2' };
  data.sessions['2026-12-10'] = { ...createSession('2026-12-10'), groups: ['core'],
    programmed: ['bird_dog', 'dead_bug'], programTitle: 'Próxima semana · Core' };
  const snapshot = structuredClone(data);
  expect(applyPublishedRoutine(data, '2026-12-09')).toBe(data);
  expect(data).toEqual(snapshot);
});
