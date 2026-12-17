import { gymDay } from './gymRoutine';
import type { CatalogExercise, Session } from '../db/schema';
import { buildExerciseList, restSeconds } from './session';
import { homePrescription } from './homeRoutine';
import { travelPrescription } from './routineTravel';

export interface WorkoutDuration {
  label: string; minSeconds: number; maxSeconds: number; warmupSeconds: number;
  workMinSeconds: number; workMaxSeconds: number; restSeconds: number;
  restMaxSeconds: number; transitionSeconds: number; assumptions: string[];
}
function range(value: string): [number, number] | null {
  const match = value.match(/(\d+)(?:\s*[–-]\s*(\d+))?/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2] ?? match[1])];
}
/** An estimate of the selected workout, never elapsed time or a fixed format label. */
export function estimateWorkoutDuration(
  session: Session, all: Record<string, CatalogExercise>, sessions: Record<string, Session> = {},
): WorkoutDuration | null {
  const entries = buildExerciseList(session, all, sessions);
  if (!entries.length) return null;
  let workMinSeconds = 0, workMaxSeconds = 0, internalMin = 0, internalMax = 0;
  let usesGenericTempo = false;
  for (const entry of entries) {
    const exercise = all[entry.id];
    if (!exercise) return null;
    const home = gymDay(session)?.prescriptions[entry.id] ?? homePrescription(session, entry.id);
    const rx = home ?? travelPrescription(session, entry.id) ?? exercise;
    const sets = range(rx.sets);
    if (!sets || sets[0] < 1) return null;
    let low: number, high: number;
    if (home) { low = home.workMinSeconds; high = home.workMaxSeconds; }
    else {
      // A cycle is not one normal repetition. Unknown cycles require a defined
      // prescription before a number can be displayed honestly.
      if (/ida|vuelta|pasos|ciclo/i.test(rx.reps)) return null;
      const repetitions = range(rx.reps);
      if (!repetitions) return null;
      const sides = /c\s*\/\s*lado|por lado|cada lado/i.test(rx.reps) ? 2 : 1;
      const timed = /\d\s*(?:s|seg|min)\b/i.test(rx.reps);
      const multiplier = timed ? /min\b/i.test(rx.reps) ? 60 : 1 : 3;
      low = repetitions[0] * multiplier * sides;
      high = repetitions[1] * multiplier * sides;
      usesGenericTempo ||= !timed;
    }
    const rest = home?.restSeconds ?? restSeconds(rx.rest);
    if (!Number.isFinite(rest)) return null;
    workMinSeconds += sets[0] * low; workMaxSeconds += sets[1] * high;
    internalMin += (sets[0] - 1) * rest; internalMax += (sets[1] - 1) * rest;
  }
  const warmupSeconds = 300;
  // Each window includes recovery and preparing the next exercise. Do not
  // also count the previous exercise's final rest or the same setup again.
  const transitionSeconds = Math.max(0, entries.length - 1) * 60;
  const minSeconds = warmupSeconds + workMinSeconds + internalMin + transitionSeconds;
  const maxSeconds = warmupSeconds + workMaxSeconds + internalMax + transitionSeconds;
  const lowMinutes = Math.floor(minSeconds / 60), highMinutes = Math.ceil(maxSeconds / 60);
  return { label: `≈${lowMinutes === highMinutes ? lowMinutes : `${lowMinutes}–${highMinutes}`} min`,
    minSeconds, maxSeconds, warmupSeconds, workMinSeconds, workMaxSeconds,
    restSeconds: internalMin, restMaxSeconds: internalMax, transitionSeconds,
    assumptions: ['Entrada en calor: 2 minutos de marcha suave, 2 de movilidad del día y 1 de ensayo fácil del primer ejercicio, sin contar ese ensayo como serie de trabajo.',
      usesGenericTempo ? 'Repeticiones estimadas a 3 segundos; los tiempos de sostén se cuentan en segundos.' : 'Se usa el ritmo indicado en las fichas de esta sesión.',
      'Las repeticiones o tiempos por lado incluyen ambos lados.',
      'Un minuto entre ejercicios incluye recuperación y cambio de material; no se cuenta dos veces.',
      'Es una estimación de la sesión completa, no el tiempo real medido.'] };
}
