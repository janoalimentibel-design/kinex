import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { Sheet } from '../src/components/sheets';
import type { Ctx } from '../src/components/types';
import { CATALOG } from '../src/data/exercises';
import { RETIRED_EXERCISES } from '../src/data/gym';
import { createDefaultPlan, GROUP_IDS, type CustomExercise, type Mode, type Session } from '../src/db/schema';
import { parseBackup, serializeBackup } from '../src/db/backup';
import { editExercise } from '../src/logic/exerciseEdits';
import { THREE_ID } from '../src/logic/gymRoutine';
import { manualExerciseChoices } from '../src/logic/manualExerciseChoices';
import { buildExerciseList, createSession } from '../src/logic/session';

const custom: CustomExercise = { ...CATALOG.lying_leg_raise, id: 'u_personal', name: 'Abdominal personal', tags: ['personal'] };
const all = { ...CATALOG, [custom.id]: custom };

test('manual choices cover the whole library in each muscle, including personal and advanced exercises', () => {
  for (const group of GROUP_IDS) {
    const expected = Object.values(all).filter(exercise => exercise.group === group && !RETIRED_EXERCISES.has(exercise.id));
    const choices = manualExerciseChoices(all, group);
    expect(new Set(choices.map(exercise => exercise.id)), group).toEqual(new Set(expected.map(exercise => exercise.id)));
  }
  const ids = manualExerciseChoices(all, 'core', ['cable_pallof']).map(exercise => exercise.id);
  expect(ids).toEqual(expect.arrayContaining(['lying_leg_raise', 'ab_wheel', 'kneeling_cable_crunch', custom.id]));
  expect(ids).not.toContain('cable_pallof');
});

test.each<Mode>(['peso', 'sinpeso', 'mix'])('gym add and replace sheets show all manual choices in %s mode, including yesterday’s exercise', mode => {
  const session: Session = {
    ...createSession('2026-12-22'), groups: ['core'], mode,
    programTitle: 'Gimnasio B · Piernas y abdomen', selectedExercises: ['cable_pallof'],
  };
  const yesterday: Session = { ...createSession('2026-12-21'), completed: { lying_leg_raise: true } };
  const ctx = {
    allEx: all, session,
    data: { sessions: { [session.date]: session, [yesterday.date]: yesterday }, custom: { [custom.id]: custom }, plan: { ...createDefaultPlan(), routineRevision: THREE_ID } },
  } as unknown as Ctx;
  for (const modal of [{ type: 'addToGroup', group: 'core' }, { type: 'replace', origId: 'cable_pallof', group: 'core' }] as const) {
    const html = renderToStaticMarkup(createElement(Sheet, { ctx, modal }));
    for (const id of ['lying_leg_raise', 'ab_wheel', 'kneeling_cable_crunch', custom.id]) expect(html, `${modal.type}: ${id}`).toContain(all[id].name);
    expect(html).not.toContain(CATALOG.cable_pallof.name);
  }
});

test('a manual bodyweight replacement in a weighted gym session replaces one slot and survives backup with unrelated records intact', () => {
  const session: Session = {
    ...createSession('2026-12-22'), groups: ['core', 'pierna'], mode: 'peso',
    programTitle: 'Gimnasio B · Piernas y abdomen', selectedExercises: ['cable_pallof', 'goblet_squat'],
    completed: { goblet_squat: true }, setLogs: { goblet_squat: [{ reps: 10, load: 12, rpe: 7, done: true }] },
  };
  const original = JSON.stringify(session);
  const replaced = editExercise(session, { type: 'replace', id: 'cable_pallof', replacement: 'lying_leg_raise' }, all, {});
  const restored = parseBackup(serializeBackup({ sessions: [replaced], customExercises: [custom], plan: createDefaultPlan() })).data.sessions[0];
  expect(buildExerciseList(restored, all, {}).map(entry => entry.id)).toEqual(['lying_leg_raise', 'goblet_squat']);
  expect(restored.completed.goblet_squat).toBe(true);
  expect(restored.setLogs).toEqual(session.setLogs);
  expect(restored.manuallyEdited).toBe(true);
  expect(JSON.stringify(session)).toBe(original);
});
