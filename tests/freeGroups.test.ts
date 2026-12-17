import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { createDefaultPlan, type Session } from '../src/db/schema';
import { parseBackup, serializeBackup } from '../src/db/backup';
import { editExercise } from '../src/logic/exerciseEdits';
import { editSession } from '../src/logic/editSession';
import { createSession } from '../src/logic/session';

test('add any muscle or exercise, keep manual choices on extension and backup', () => {
  let day: Session = {
    ...createSession('2026-12-18'), groups: ['pecho', 'bicep'], mode: 'sinpeso',
    selectedExercises: ['pushup', 'dumbbell_curl'], completed: { pushup: true },
  };
  for (const id of ['pullup', 'pec_deck', 'incline_bench_press']) {
    day = editExercise(day, { type: 'add', id }, CATALOG, {});
  }
  expect(day.groups).toEqual(['pecho', 'bicep', 'espalda']);
  const expanded = editSession(day, { groups: [...day.groups, 'core'], format: 'long' });
  expect(expanded.selectedExercises).toEqual(expect.arrayContaining(day.selectedExercises!));
  expect(expanded.selectedExercises!.some(id => CATALOG[id].group === 'core')).toBe(true);
  const backup = parseBackup(serializeBackup({ sessions: [expanded], customExercises: [], plan: createDefaultPlan() }));
  const restored = backup.data.sessions[0];
  expect(restored.groups).toEqual(['pecho', 'bicep', 'espalda', 'core']);
  expect(restored.selectedExercises).toEqual(expanded.selectedExercises);
  expect(restored.completed.pushup).toBe(true);
});
