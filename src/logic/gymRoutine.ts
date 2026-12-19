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
export const THREE_ID = '2026-12-21-gym-r1';
const heavy = (cue: string) => reps(4, 8, 10, 4, 120, cue + ' ' + main);
const accessory = (cue: string) => reps(3, 10, 12, 4, 80, cue + ' ' + control);
const three = [
  day('2026-12-21', 'Gimnasio A · Pecho, hombros y tríceps', ['pecho','hombro','tricep'], {
    bench_press: heavy('Usá soportes de seguridad o ayuda para la barra. Apoyá bien los pies.'),
    incline_bench_press: heavy('Usá mancuernas y una inclinación moderada.'),
    pec_deck: accessory('Acercá los brazos sin adelantar los hombros.'),
    dumbbell_shoulder_press: accessory('Empujá las pesas hacia arriba sin arquear la espalda.'),
    lateral_raise_db: accessory('Elevá las dos mancuernas sin encoger los hombros.'),
    external_rot: reps(3, 8, 9, 3, 60, 'Banda liviana, codo junto al torso. Girá el antebrazo hacia afuera sin mover el tronco. ' + control, 2),
    straight_bar_pressdown: accessory('Mantené los codos junto al torso al extender en polea alta.'),
    overhead_triceps_db: accessory('Sostené una mancuerna con ambas manos y mantené las costillas quietas.'),
  }),
  day('2026-12-22', 'Gimnasio B · Piernas y abdomen', ['pierna','core'], {
    goblet_squat: heavy('Mancuerna junto al pecho. Conservá los talones apoyados.'),
    hip_thrust: heavy('Banco estable y mancuerna sobre la pelvis. Terminá sin arquear la espalda.'),
    lunge_back_assist: reps(3, 6, 6, 4, 80, 'Usá un apoyo firme y bajá con control. ' + control, 2),
    bench_leg_extension: accessory('Alineá las rodillas con el pivote del accesorio.'),
    hams_bridge_steps: { ...days[1].prescriptions.hams_bridge_steps, sets: '3', rest: '80s', restSeconds: 80 },
    standing_calf_raise: accessory('Mancuerna en una mano y apoyo en la otra. Pausá arriba sin rebotar.'),
    lying_leg_raise: accessory('Bajá hasta donde la pelvis siga quieta. Flexioná las rodillas para simplificar.'),
    side_plank: { sets: '3', reps: '20–25s c/lado', rest: '80s', restSeconds: 80, workMinSeconds: 40, workMaxSeconds: 50,
      instruction: 'Codo bajo el hombro y pelvis alineada. Completá ambos lados antes de descansar. Apoyá las rodillas si perdés la postura.' },
  }),
  day('2026-12-23', 'Gimnasio C · Espalda, bíceps y hombros', ['espalda','bicep','hombro'], {
    lat_pulldown_chest: heavy('Acercá la barra al pecho sin inclinarte hacia atrás.'),
    chest_supported_db_row: heavy('Pecho en el banco inclinado, codos algo abiertos hacia las costillas altas.'),
    cable_low_row: accessory('Agarre cerrado y codos junto al cuerpo. Llevá el agarre hacia la cintura.'),
    cable_pullover: accessory('Bajá hacia los muslos manteniendo el ángulo del codo.'),
    incline_db_curl: accessory('Espalda apoyada y palmas hacia arriba. Flexioná los dos brazos juntos.'),
    hammer_curl_db: accessory('Subí ambas mancuernas a la vez con las palmas enfrentadas.'),
    incline_reverse_fly: accessory('Apoyá el pecho y abrí los brazos con poco peso.'),
    face_pull_h: accessory('Banda a la altura de la cara. Separá las manos al acercarlas a la frente.'),
  }),
];

export function activeGymDay(s: Session, revision?: string) {
  return (revision === THREE_ID ? three : days).find(d => s.programTitle === d.label);
}
export function gymDay(s: Session) { return activeGymDay(s, THREE_ID) ?? activeGymDay(s, GYM_ID); }

export function applyGymRoutine(data: AppData, today: string): AppData {
  const revision = data.plan.routineRevision;
  const nextWeek = revision === THREE_ID || today >= '2026-12-19';
  const id = nextWeek ? THREE_ID : GYM_ID;
  const templates = nextWeek ? three : days;
  const installed = revision === id;
  if (!installed && (today < '2026-12-17' || today > '2026-12-27' || (data.plan.routineRevision ?? '').slice(0,10) >= templates[0].date)) return data;
  const sessions = { ...data.sessions };
  const pending = installed
    ? Object.values(sessions).filter(s => activeGymDay(s, id) && !protectedDay(s)).sort((a,b) => a.date.localeCompare(b.date))
    : templates.map(d => ({ ...createSession(d.date), groups: [...d.groups], mode: 'mix' as const, format: nextWeek ? 'long' as const : 'ext' as const,
        selectedExercises: [...d.ids], programTitle: d.label }));
  if (installed && !pending.some(s => s.date < today)) return data;
  if (installed) for (const s of pending) delete sessions[s.date];
  let next = today;
  for (const s of pending) {
    if (next < s.date) next = s.date;
    while (sessions[next]) {
      const old = sessions[next];
      if (!protectedDay(old) && (homeRoutineDay(old) || (nextWeek && activeGymDay(old, GYM_ID)) || isUntouchedAutomaticDraft(old) || (!old.programTitle && !old.selectedExercises && !old.programmed))) break;
      next = addDays(next, 1);
    }
    sessions[next] = { ...s, date: next };
    next = addDays(next, 1);
  }
  if (installed) return { ...data, sessions };
  if (nextWeek) return { ...data, sessions, plan: { ...data.plan, routineRevision: THREE_ID, reviewedWeek: '2026-12-21',
    week: '21–23 dic', focus: 'Fuerza con pesas', secondary: 'Tres sesiones de gimnasio',
    objective: 'Lunes · Pecho, hombros y tríceps. Martes · Piernas y abdomen. Miércoles · Espalda, bíceps y hombros posteriores.',
    notes: 'Cada día incluye 5 minutos de entrada en calor y 50–55 minutos de fuerza con pausas y cambios de ejercicio. Dejá 2–3 repeticiones en reserva. Podés sumar grupos y ejercicios a tu gusto.' } };
  return { ...data, sessions, plan: { ...data.plan, routineRevision: GYM_ID, reviewedWeek: '2026-12-14',
    week: 'Gimnasio · desde el 18 dic', focus: 'Fuerza con pesas', secondary: 'Dos sesiones en orden',
    objective: 'A · Empuje y cuádriceps. B · Tirón, glúteos, isquios y abdomen. Si faltás, seguí por la sesión pendiente.',
    notes: 'Empezá con cinco minutos de entrada en calor. Elegí una carga que te deje 2–3 repeticiones en reserva. Registrá los kilos de cada serie.' } };
}
