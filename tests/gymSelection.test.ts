import { expect, test } from 'vitest';
import { CATALOG } from '../src/data/exercises';
import { editSession } from '../src/logic/editSession';
import { gymPool, gymChoices } from '../src/logic/gymSelection';
import { createSession } from '../src/logic/session';
import type { Session } from '../src/db/schema';

const current: Session = { ...createSession('2026-12-22'), mode: 'mix', groups: ['pecho'], selectedExercises: ['pec_deck'] };
const yesterday = { ...createSession('2026-12-21'), completed: { lat_pulldown_chest: true } };
const previous = { ...createSession('2026-12-19'), completed: { chest_supported_db_row: true } };
const sessions = { [yesterday.date]: yesterday, [previous.date]: previous };

test('gym additions retain the selection, skip yesterday and prioritize older exercises', () => {
  const edited = editSession(current, { groups: ['pecho', 'espalda'] }, CATALOG, sessions, undefined, undefined, true);
  expect(edited.selectedExercises).toEqual(['pec_deck', 'cable_low_row', 'cable_pullover']);
  expect(gymChoices('espalda', current.date, sessions)).not.toContain('lat_pulldown_chest');
});

test('gym title alone selects weights but honors explicit bodyweight mode', () => {
  const gym = { ...current, programTitle: 'Gimnasio · Fuerza' };
  const changed = editSession(gym, { groups: ['espalda'] });
  expect(changed.selectedExercises).toEqual(['lat_pulldown_chest', 'chest_supported_db_row']);
  const free = editSession(changed, { mode: 'sinpeso' });
  expect(free.selectedExercises?.length).toBeGreaterThan(0);
  for (const id of free.selectedExercises!) expect(CATALOG[id].modes).toContain('sinpeso');
});

test('gym pool contains only loaded options in the right group', () => {
  for (const [group, ids] of Object.entries(gymPool)) for (const id of ids) {
    expect(CATALOG[id]?.group, id).toBe(group);
    expect(CATALOG[id].modes, id).toContain('peso');
    expect(CATALOG[id].name).not.toMatch(/banda/i);
  }
});

test('legacy bands and yesterday’s leg extension alias are not reintroduced', () => {
  const old: Session = { ...current, selectedExercises: undefined, programmed: ['band_press', 'band_close_press'] };
  const changed = editSession(old, { mode: 'peso' }, CATALOG, sessions, undefined, undefined, true);
  expect(changed.selectedExercises).toEqual(['bench_press', 'incline_bench_press']);
  const legs = gymChoices('pierna', current.date, { [yesterday.date]: { ...yesterday, completed: { leg_ext: true } } });
  expect(legs).not.toContain('bench_leg_extension');
  expect(legs.slice(0, 3)).toEqual(['goblet_squat', 'hip_thrust', 'standing_calf_raise']);
});
