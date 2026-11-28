import type { AppData } from '../db/bootstrap';
import type { GroupId } from '../db/schema';
import { hasActivity } from './activity';
import { createSession } from './session';

export const TRAVEL_ID = '2026-11-30-bandas-r1';
export const TRAVEL_START = '2026-11-30';
export const TRAVEL_DAYS = [
  { date: TRAVEL_START, label: 'Lunes · Remo, pecho y core', groups: ['espalda', 'pecho', 'bicep', 'core'],
    ids: ['band_row', 'band_press', 'curl_band', 'pallof', 'pull_apart_back'], gym: 'chest_supported_db_row' },
  { date: '2026-12-02', label: 'Miércoles · Piernas, hombros y core', groups: ['pierna', 'hombro', 'core'],
    ids: ['sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'lat_raise_band', 'dead_bug'], gym: 'leg_press_incline' },
  { date: '2026-12-04', label: 'Viernes · Espalda, pecho y tríceps', groups: ['espalda', 'pecho', 'tricep', 'bicep'],
    ids: ['band_row', 'incline_pushup', 'pressdown_band', 'face_pull', 'hammer_band'], gym: 'dumbbell_floor_press' },
  { date: '2026-12-06', label: 'Domingo · Opcional suave', groups: ['pierna', 'core'],
    ids: ['standing_calf_raise', 'glute_bridge', 'bird_dog'], gym: undefined },
] satisfies { date: string; label: string; groups: GroupId[]; ids: string[]; gym?: string }[];

export const TRAVEL_TITLE = 'Viaje · Semana con bandas';
export const TRAVEL_RULE = 'Hacé 4–5 minutos de entrada en calor y una serie fácil para probar. En los dos primeros ejercicios de cada día principal, terminá las series con 2–3 repeticiones en reserva si el movimiento se siente bien. En los otros dejá 3–4. Si aumenta el dolor durante la sesión o quedás peor al día siguiente, bajá la tensión o el recorrido y omití el ejercicio si sigue molestando. Usá un anclaje firme y una banda en buen estado.';

export function travelPrescription(date: string, id: string) {
  const day = TRAVEL_DAYS.find(item => item.date === date);
  if (!day || (!day.ids.includes(id) && day.gym !== id)) return undefined;
  const main = day.gym !== undefined && day.ids.indexOf(id) >= 0 && day.ids.indexOf(id) < 2;
  const reps: Record<string, string> = {
    pallof: '8–10 c/lado', dead_bug: '6–8 c/lado', bird_dog: '6–8 c/lado',
    standing_calf_raise: '12–15', sit_to_stand: '8–12', incline_pushup: '8–12',
    pull_apart_back: '12–15', face_pull: '12–15', lat_raise_band: '12–15',
  };
  const instructions: Record<string, string> = {
    glute_bridge: 'Si tenés una minibanda, ponela por encima de las rodillas y mantené una presión suave hacia afuera durante el puente. Terminá con las costillas quietas y sin arquear la espalda.',
    sit_to_stand: 'Usá una silla firme. Ajustá la altura y el recorrido a lo que tolere la rodilla. Bajá en 2–3 segundos.',
    leg_press_incline: 'Empezá liviano, con un recorrido cómodo y la pelvis apoyada.',
  };
  return {
    sets: main ? '3' : '2',
    reps: reps[id] ?? (id === day.gym ? '8–12' : '10–15'),
    rest: main || id === day.gym ? '75–90s' : '45–60s',
    instruction: instructions[id],
  };
}

export function applyTravelRoutine(data: AppData, today: string, force = false): AppData {
  const revision = data.plan.routineRevision ?? '';
  if (!force || today < '2026-11-28' || today > '2026-12-06' ||
      revision === TRAVEL_ID || /^\d{4}-\d{2}-\d{2}/.test(revision) && revision.slice(0, 10) > TRAVEL_START) return data;

  const sessions = { ...data.sessions };
  for (const day of TRAVEL_DAYS) {
    const existing = sessions[day.date];
    if (day.date < today || (existing && (
      hasActivity(existing) || existing.saved || existing.manuallyEdited || existing.planner?.locked ||
      existing.selectedExercises !== undefined || existing.metrics || existing.checkin ||
      existing.exerciseLog?.length || Object.keys(existing.completed).length ||
      Object.keys(existing.setLogs ?? {}).length || Object.keys(existing.replacements).length ||
      existing.extras.length || (existing.programmed?.length && existing.planner?.source !== 'adaptive')
    ))) continue;
    sessions[day.date] = {
      ...createSession(day.date), mode: 'mix', format: day.gym ? 'ext' : 'base',
      groups: [...day.groups], selectedExercises: [...day.ids],
      programTitle: `${TRAVEL_TITLE} · ${day.label}`,
    };
  }
  return {
    ...data, sessions,
    plan: {
      ...data.plan, routineRevision: TRAVEL_ID, reviewedWeek: TRAVEL_START, week: '30 nov – 6 dic',
      focus: 'Mantener fuerza durante el viaje', secondary: 'Espalda · bandas · core',
      objective: 'Tres sesiones de 30–35 min y un domingo suave opcional. Si hay gimnasio, podés sumar un ejercicio de pesas al día.',
      notes: TRAVEL_RULE,
    },
  };
}
