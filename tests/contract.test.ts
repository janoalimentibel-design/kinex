// Contratos heredados de A2.8 (tests/kinex.test.js) — mismas garantías, nueva base.
import fs from 'node:fs';
import { expect, test } from 'vitest';
import { CATALOG, FORMATS, GROUPS } from '../src/data/exercises';
import { REAL_IMAGES } from '../src/data/images';
import type { GroupId } from '../src/db/schema';
import { buildExerciseList, createSession, isModeCompatible, nextSessionSuggestion, suggestedGroups, weeklyCoveragePairs } from '../src/logic/session';

test('las vistas y controles principales siguen presentes', () => {
  const sources = fs
    .readdirSync(new URL('../src/components', import.meta.url))
    .map((f) => fs.readFileSync(new URL('../src/components/' + f, import.meta.url), 'utf8'))
    .join('\n');
  for (const id of ['view-today', 'view-lib', 'view-hist', 'view-plan', 'view-requests']) expect(sources).toContain(id);
  for (const label of ['Sensaciones y notas', 'Exportar backup', 'Importar', 'Copiar resumen', 'Enviar a GitHub']) expect(sources).toContain(label);
});

test('formatos y grupos mantienen el contrato de A2.6', () => {
  expect(Object.keys(FORMATS)).toEqual(['base', 'ext', 'long']);
  expect(FORMATS.base.perGroup).toBe(2);
  expect(FORMATS.ext.extraOne).toBe(true);
  expect(FORMATS.long.perGroup).toBe(3);
  expect(Object.keys(GROUPS)).toHaveLength(8);
});

test('el catálogo incluye la base original y los ejercicios de fuerza solicitados', () => {
  const all = Object.values(CATALOG);
  expect(all).toHaveLength(174);
  const byGroup: Record<string, number> = {};
  for (const e of all) byGroup[e.group] = (byGroup[e.group] ?? 0) + 1;
  expect(byGroup).toEqual({ pierna: 43, espalda: 24, pecho: 18, hombro: 16, bicep: 17, tricep: 18, core: 31, aerobico: 7 });
  for (const id of ['back_squat', 'romanian_deadlift', 'bench_press', 'dumbbell_curl', 'ab_wheel', 'rowing_erg', 'cable_face_pull', 'cable_pallof', 'lying_leg_raise', 'reverse_crunch', 'russian_twist', 'bicycle_crunch', 'seated_band_leg_curl', 'supine_band_pullover']) {
    expect(CATALOG[id], `falta ${id}`).toBeDefined();
  }
});

test('el aeróbico diario no convierte la sugerencia de fuerza en una sesión aeróbica', () => {
  const plan = { week: 'Festival', focus: 'Resistencia de pie', secondary: 'Aeróbico', objective: 'Festival dos días', rule: '', notes: '' };
  const suggestion = nextSessionSuggestion('2026-08-03', {}, plan);
  expect(suggestion.groups).not.toContain('aerobico');
  expect(suggestion.reason).toContain('aparte');
});

test('ninguna ficha usa la plantilla genérica de cues heredada del prototipo', () => {
  // La plantilla genérica de A2.8 ("Controlá el movimiento", ...) fue reemplazada
  // por técnica específica en cada ficha; este test evita que vuelva a entrar.
  for (const e of Object.values(CATALOG)) {
    expect(e.cues.length, `${e.name}: sin puntos técnicos`).toBeGreaterThanOrEqual(3);
    expect(e.errors.length, `${e.name}: sin errores comunes`).toBeGreaterThanOrEqual(2);
    expect(e.cues[0], `${e.name}: cues genéricas`).not.toBe('Controlá el movimiento');
  }
});

test('la sesión inicial conserva modo mixto y dos grupos', () => {
  const session = createSession('2026-06-27');
  expect(session.mode).toBe('mix');
  expect(session.format).toBe('base');
  expect(session.groups).toHaveLength(2);
});

test('una sesión aeróbica sola se puede registrar sin agregar otro grupo', () => {
  const session = { ...createSession('2026-06-27'), groups: ['aerobico'] as GroupId[] };
  expect(buildExerciseList(session, CATALOG, {})).toHaveLength(2);
  expect(buildExerciseList(session, CATALOG, {}).every((entry) => entry.group === 'aerobico')).toBe(true);
});

test('compatibilidad de modo respeta peso, sinpeso y mixto', () => {
  expect(isModeCompatible(CATALOG.pushup, 'sinpeso')).toBe(true);
  expect(isModeCompatible(CATALOG.pushup, 'peso')).toBe(false);
  expect(isModeCompatible(CATALOG.pushup, 'mix')).toBe(true);
});

test('Base arma 4 ejercicios, Extendido 5 y Largo 6, sin avanzados automáticos', () => {
  const session = createSession('2026-07-06');
  expect(buildExerciseList(session, CATALOG, {})).toHaveLength(4);
  expect(buildExerciseList({ ...session, format: 'ext' }, CATALOG, {})).toHaveLength(5);
  const long = buildExerciseList({ ...session, format: 'long' }, CATALOG, {});
  expect(long).toHaveLength(6);
  for (const entry of long) expect(CATALOG[entry.id].level).not.toBe('Avanzado');
});

test('la dominada asistida con banda queda disponible, pero no se sugiere automáticamente', () => {
  for (let day = 1; day <= 31; day++) {
    const date = `2026-08-${String(day).padStart(2, '0')}`;
    const session = { ...createSession(date), groups: ['espalda', 'pecho'] as ['espalda', 'pecho'] };
    expect(buildExerciseList(session, CATALOG, {}).map((entry) => entry.id)).not.toContain('pullup_band');
  }
  expect(CATALOG.pullup_band).toBeDefined();
});

test('las prioridades semanales incluyen dominada y el accesorio de piernas fotografiado', () => {
  const back = { ...createSession('2026-08-03'), groups: ['espalda', 'pecho'] as ['espalda', 'pecho'] };
  expect(buildExerciseList(back, CATALOG, {}).map((entry) => entry.id)).toContain('pullup');

  const legs = { ...createSession('2026-08-03'), groups: ['pierna', 'core'] as ['pierna', 'core'] };
  const legIds = buildExerciseList(legs, CATALOG, {}).filter((entry) => entry.group === 'pierna').map((entry) => entry.id);
  expect(legIds).toContain('bench_leg_extension');
  expect(legIds).not.toContain('leg_ext');
  expect(legIds).not.toContain('lying_leg_curl');
});

test('Core propone un bloque mínimo de cuatro y los grupos anteriores reequilibran la semana', () => {
  const session = { ...createSession('2026-07-07'), groups: ['pierna', 'core'] as ['pierna', 'core'] };
  expect(buildExerciseList(session, CATALOG, {}).filter((entry) => entry.group === 'core')).toHaveLength(4);

  const monday = { ...createSession('2026-07-06'), saved: true, groups: ['pierna', 'core'] as ['pierna', 'core'] };
  expect(suggestedGroups('2026-07-07', { '2026-07-06': monday })).not.toEqual(['pierna', 'core']);
});

test('la semana programada cubre los siete grupos antes de repetir y la sugerencia completa pendientes', () => {
  const pairs = weeklyCoveragePairs({}, '2026-09-07');
  const groups = pairs.flat();
  expect(pairs).toHaveLength(4);
  expect(new Set(groups)).toEqual(new Set(['pierna', 'espalda', 'pecho', 'hombro', 'bicep', 'tricep', 'core']));

  const monday = { ...createSession('2026-09-07'), saved: true, groups: ['espalda', 'core'] as ['espalda', 'core'] };
  const tuesday = { ...createSession('2026-09-08'), saved: true, groups: ['pierna', 'hombro'] as ['pierna', 'hombro'] };
  expect(suggestedGroups('2026-09-11', { '2026-09-07': monday, '2026-09-08': tuesday })).toEqual(['pecho', 'bicep']);
});

test.each([
  ['Batch 1', ['pushup', 'pullup', 'step_bajo']],
  ['Batch 2', ['dead_bug', 'bird_dog', 'wall_sit']],
  ['Batch Core', ['plank_short', 'side_plank', 'reverse_crunch']],
])('%s tiene tres assets externos distintos por ejercicio', (_batch, ids) => {
  for (const id of ids) {
    const phases = Object.values(REAL_IMAGES[id].phases);
    expect(phases).toHaveLength(3);
    expect(new Set(phases).size).toBe(3);
    for (const asset of phases) {
      expect(asset.startsWith('data:')).toBe(false);
      // Los assets ahora viven en public/ (Vite los sirve en la raíz).
      const onDisk = new URL('../public/' + asset.replace(/^\.\//, ''), import.meta.url);
      expect(fs.existsSync(onDisk), `${id}: falta ${asset}`).toBe(true);
    }
  }
});
