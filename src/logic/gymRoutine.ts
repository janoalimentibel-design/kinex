import type { AppData } from '../db/bootstrap';
import type { Session } from '../db/schema';
import { addDays, day, homeRoutineDay, protectedDay, reps } from './homeRoutine';
import { isUntouchedAutomaticDraft } from './pendingCorePreferences';
import { createSession } from './session';

export const GYM_ID = '2026-12-18-gym-r1';
const main = 'Dejá 2–3 repeticiones en reserva.';
const control = 'Dejá 3 repeticiones en reserva y evitá el impulso.';
const days = [
  day('2026-12-18', 'Gimnasio A · Pecho, cuádriceps y tríceps', ['pecho','pierna','hombro','tricep'], {
    incline_bench_press: reps(3, 8, 10, 4, 90, 'Banco con inclinación moderada y mancuernas. Mantené los pies firmes. ' + main),
    pec_deck: reps(2, 10, 12, 3, 60, 'Acercá los brazos sin adelantar los hombros. ' + control),
    goblet_squat: reps(3, 10, 12, 4, 90, 'Mancuerna cerca del pecho. Bajá hasta donde puedas mantener los talones apoyados. ' + main),
    bench_leg_extension: reps(2, 12, 15, 3, 60, 'Alineá la rodilla con el eje del accesorio y bajá el rodillo despacio. ' + control),
    lateral_raise_db: reps(3, 12, 15, 3, 60, 'Subí ambas mancuernas sin encoger los hombros. ' + control),
    straight_bar_pressdown: reps(3, 10, 12, 3, 60, 'Polea alta, codos junto al torso. Extendé sin balancearte. ' + control),
  }),
  day('2026-12-19', 'Gimnasio B · Espalda, glúteos y bíceps', ['espalda','pierna','bicep','core'], {
    lat_pulldown_chest: reps(3, 8, 10, 4, 90, 'Llevá la barra hacia el pecho y dejala volver con control. ' + main),
    chest_supported_db_row: reps(3, 10, 12, 3, 75, 'Pecho apoyado en banco inclinado. Remá con las dos mancuernas hacia las costillas. ' + main),
    hip_thrust: reps(3, 10, 12, 4, 90, 'Banco estable y mancuerna sobre la pelvis. Terminá sin arquear la espalda. ' + main),
    hams_bridge_steps: { sets: '2', reps: '4–5 idas y vueltas', rest: '60s', restSeconds: 60, workMinSeconds: 32, workMaxSeconds: 50,
      instruction: 'Desde el puente en el suelo, alejá los talones a pasos cortos y volvé en 8–10 segundos. Acortá el recorrido si baja la pelvis. ' + control },
    incline_db_curl: reps(3, 10, 12, 3, 60, 'Espalda apoyada y palmas hacia arriba. Flexioná ambos codos a la vez. ' + control),
    lying_leg_raise: reps(2, 8, 12, 4, 45, 'Bajá las piernas solo mientras puedas mantener la pelvis quieta. Flexioná las rodillas para simplificar. ' + control),
  }),
];
export function gymDay(s: Session) { return days.find(d => s.programTitle === d.label); }

export function applyGymRoutine(data: AppData, today: string): AppData {
  const installed = data.plan.routineRevision === GYM_ID;
  if (!installed && (today < '2026-12-17' || today > '2026-12-24' || (data.plan.routineRevision ?? '').slice(0,10) >= days[0].date)) return data;
  const sessions = { ...data.sessions };
  const pending = installed
    ? Object.values(sessions).filter(s => gymDay(s) && !protectedDay(s)).sort((a,b) => a.date.localeCompare(b.date))
    : days.map(d => ({ ...createSession(d.date), groups: [...d.groups], mode: 'mix' as const, format: 'ext' as const,
        selectedExercises: [...d.ids], programTitle: d.label }));
  if (installed && !pending.some(s => s.date < today)) return data;
  if (installed) for (const s of pending) delete sessions[s.date];
  let next = today;
  for (const s of pending) {
    if (next < s.date) next = s.date;
    while (sessions[next]) {
      const old = sessions[next];
      if (!protectedDay(old) && (homeRoutineDay(old) || isUntouchedAutomaticDraft(old) || (!old.programTitle && !old.selectedExercises && !old.programmed))) break;
      next = addDays(next, 1);
    }
    sessions[next] = { ...s, date: next };
    next = addDays(next, 1);
  }
  if (installed) return { ...data, sessions };
  return { ...data, sessions, plan: { ...data.plan, routineRevision: GYM_ID, reviewedWeek: '2026-12-14',
    week: 'Gimnasio · desde el 18 dic', focus: 'Fuerza con pesas', secondary: 'Dos sesiones en orden',
    objective: 'A · Empuje y cuádriceps. B · Tirón, glúteos, isquios y abdomen. Si faltás, seguí por la sesión pendiente.',
    notes: 'Empezá con cinco minutos de entrada en calor. Elegí una carga que te deje 2–3 repeticiones en reserva. Registrá los kilos de cada serie.' } };
}
