import { GROUPS } from '../data/exercises';
import type { AppData } from '../db/bootstrap';
import type { CatalogExercise, GroupId, Session } from '../db/schema';
import { completedIds, hasActivity } from './activity';
import { createSession, isoDate } from './session';
import { isUntouchedAutomaticDraft } from './pendingCorePreferences';

export const HOME_ROUTINE_ID = '2026-12-09-casa-r1';
export const HOME_ROUTINE_TITLE = 'Rutina en casa';
export const HOME_ROUTINE_START = '2026-12-09';

export interface HomePrescription {
  sets: string; reps: string; rest: string; instruction: string;
  workMinSeconds: number; workMaxSeconds: number; restSeconds: number;
}
export interface HomeDay {
  date: string; label: string; groups: GroupId[]; ids: string[];
  prescriptions: Record<string, HomePrescription>;
}
const main = 'Terminá con 2–3 repeticiones posibles en reserva y técnica estable.';
const accessory = 'Terminá con 3–4 repeticiones posibles en reserva; priorizá control.';
const weights = 'Usá tus pesas con una carga que puedas controlar, sin fijar kilos ni aumentos automáticos.';
export function reps(sets: number, low: number, high: number, seconds: number, rest: number, instruction: string, sides = 1): HomePrescription {
  return { sets: String(sets), reps: `${low === high ? low : `${low}–${high}`}${sides === 2 ? ' c/lado' : ''}`, rest: `${rest}s`,
    instruction: `${instruction} Ritmo orientativo: ${seconds}s por repetición. ${sides === 2 ? 'Completá los dos lados antes del descanso indicado.' : ''}`.trim(),
    workMinSeconds: low * seconds * sides, workMaxSeconds: high * seconds * sides, restSeconds: rest };
}
function hold(sets: number, low: number, high: number, rest: number, instruction: string, sides = 1): HomePrescription {
  return { sets: String(sets), reps: `${low}–${high}s${sides === 2 ? ' c/lado' : ''}`, rest: `${rest}s`, instruction,
    workMinSeconds: low * sides, workMaxSeconds: high * sides, restSeconds: rest };
}
export function day(date: string, label: string, groups: GroupId[], prescriptions: Record<string, HomePrescription>): HomeDay {
  return { date, label, groups, ids: Object.keys(prescriptions), prescriptions };
}

// Five ordered sessions over seven days, starting on the first available day.
// All seven strength groups are covered before the optional fifth session.
export const HOME_DAYS: HomeDay[] = [
  day('2026-12-09', 'Espalda y bíceps', ['espalda', 'bicep'], {
    band_row: reps(3, 12, 15, 3, 90, `Sentate en el suelo, banda alrededor del centro de las suelas con calzado. Remá hacia la cintura sin balancearte. ${main}`),
    pull_apart_back: reps(3, 12, 15, 3, 60, `Banda sostenida entre las manos, sin anclaje externo. Abrí sin subir los hombros. ${accessory}`),
    dumbbell_curl: reps(3, 10, 12, 3, 75, `Curl con tus pesas, moviendo ambos brazos a la vez; cada subida y bajada cuenta como una repetición. ${weights} ${main}`),
    hammer_curl_db: reps(3, 10, 12, 3, 60, `Palmas enfrentadas. Alterná un brazo y otro y contá las repeticiones de cada lado. ${weights} ${accessory}`, 2),
    dead_bug: reps(3, 6, 8, 4, 60, 'En el suelo, alterná brazo y pierna contrarios sin perder la posición del tronco. Acortá la palanca si lo necesitás.', 2),
  }),
  day('2026-12-10', 'Piernas y core', ['pierna', 'core'], {
    goblet_squat: reps(3, 10, 12, 4, 90, `Sostené una de tus pesas cerca del pecho y usá un recorrido controlado. ${weights} ${main}`),
    banded_squat_lateral_leg: { ...reps(3, 6, 6, 4, 75, 'Una sentadilla y una elevación lateral cuentan como un ciclo de ese lado. Hacé seis por lado, alternando; cada ciclo tarda aproximadamente 4–5s. Minibanda por encima de las rodillas.', 2), workMaxSeconds: 60 },
    quadruped_kickback: reps(3, 10, 12, 3, 60, `Manos y rodillas en el suelo, rodilla flexionada y pelvis quieta. Sin banco. ${accessory}`, 2),
    side_plank: hold(3, 20, 25, 45, 'Antebrazo bajo el hombro. Podés empezar desde rodillas. Hacé ambos lados y luego descansá.', 2),
    hams_bridge_steps: { sets: '3', reps: '4–5 idas y vueltas', rest: '75s', restSeconds: 75,
      workMinSeconds: 32, workMaxSeconds: 50, instruction: 'Hombros en el suelo. Desde un puente, alejás los talones con pasos cortos y volvés: eso cuenta como una repetición completa de unos 8–10s. Acortá la salida antes de perder la pelvis.' },
  }),
  day('2026-12-12', 'Pecho, hombros y tríceps', ['pecho', 'tricep'], {
    dumbbell_floor_press: reps(3, 10, 12, 4, 90, `Press con tus pesas acostado en el suelo, sin banco. Apoyá y retiralas con control. ${weights} ${main}`),
    dumbbell_shoulder_press: reps(3, 10, 12, 4, 90, `De pie, empujá las pesas sobre los hombros sin arquear la espalda. ${weights} ${main}`),
    band_press: reps(3, 12, 15, 4, 75, `Banda alrededor de la espalda y en tus manos. Empujá al frente sin un anclaje externo. ${accessory}`),
    overhead_triceps_db: reps(3, 12, 15, 4, 75, `Sostené una pesa con ambas manos y extendé los codos sobre la cabeza dentro de un recorrido cómodo. ${weights} ${accessory}`),
    close_band: reps(2, 12, 15, 3, 60, `Banda por la espalda, codos cerca del cuerpo y manos próximas. Empujá al frente. ${accessory}`),
  }),
  day('2026-12-13', 'Piernas y estabilidad', ['pierna', 'core'], {
    split_stance_deadlift: reps(3, 8, 10, 3, 90, `Pie de atrás como apoyo, bisagra sobre la pierna delantera. Sostené tus pesas cerca de la pierna y sin exigir tocar el suelo. ${main}`, 2),
    lunge_back_assist: reps(3, 8, 10, 3, 75, `Paso corto hacia atrás, recorrido cómodo y apoyo suave de la mano en una pared si necesitás equilibrio. ${main}`, 2),
    standing_calf_raise: reps(3, 12, 15, 3, 60, `Elevá los talones sin rebotar. Podés sostener una de tus pesas y apoyar la otra mano. Único bloque de gemelos del ciclo. ${accessory}`),
    flutter_kicks: hold(3, 20, 25, 45, 'Patadas pequeñas y pelvis quieta, con las piernas a una altura que puedas controlar. Bajá la dificultad antes de perder postura.'),
    suitcase: hold(3, 30, 40, 60, 'Una pesa al costado del cuerpo. Caminá despacio sin inclinarte; si el espacio es corto, usá pasos pequeños en el lugar. Repetí con la misma pesa del otro lado.', 2),
  }),
  day('2026-12-15', 'Espalda, hombros y core', ['espalda', 'hombro'], {
    lateral_raise_db: reps(3, 12, 15, 3, 60, `Elevaciones laterales con tus pesas, sin impulso y hasta un recorrido cómodo. ${weights} ${accessory}`),
    bent_over_dumbbell_row: reps(3, 10, 12, 4, 90, `Rodillas suaves y torso inclinado desde la cadera. Remá con tus dos pesas hacia las costillas bajas sin levantar el torso ni redondear la espalda. No requiere banco. ${weights} ${main}`),
    wall_angels: reps(3, 12, 12, 4, 45, 'En una pared, deslizá los brazos de W a Y con costillas controladas. No fuerces las manos a tocarla.'),
    heel_taps: reps(3, 8, 10, 3, 45, 'En el suelo, alterná el talón que baja y contá cada lado por separado. Mantené la pelvis quieta.', 2),
    shoulder_taps: reps(3, 8, 10, 4, 75, 'Desde plancha, tocá un hombro con la mano contraria sin girar la pelvis. Separá más los pies o apoyá rodillas para reducir la dificultad.', 2),
  }),
];

export function isHomeRoutine(data: AppData): boolean { return data.plan.routineRevision === HOME_ROUTINE_ID; }
export function homeRoutineDay(session: Session): HomeDay | undefined {
  return HOME_DAYS.find(d => session.programTitle === `${HOME_ROUTINE_TITLE} · ${d.label}`);
}
export function homePrescription(session: Session, id: string): HomePrescription | undefined {
  if (homeRoutineDay(session)?.label === 'Piernas y estabilidad' && id === 'glute_bridge') {
    return reps(3, 12, 15, 3, 60, 'Puente con hombros en el suelo, sin arquear la espalda. Sustituye a gemelos cuando ya los realizaste esta semana.');
  }
  return homeRoutineDay(session)?.prescriptions[id];
}
export function routineDisplayTitle(session: Session): string | undefined {
  if (session.programTitle?.startsWith('Gimnasio ')) {
    return session.programTitle.split(' · ')[0] + ' · ' + session.groups.map(g => GROUPS[g].label).join(' + ');
  }
  return homeRoutineDay(session)?.label ?? session.programTitle?.replace(/^Viaje · Semana con bandas · /, '').replace(/^Viaje con bandas · /, '');
}
const allowed = new Set([...HOME_DAYS.flatMap(d => d.ids), 'band_sh_press', 'lat_raise_band', 'curl_band', 'hammer_band',
  'alt_curl_band', 'pushup', 'serratus_pushup', 'pike', 'plank_short', 'glute_bridge', 'bird_dog',
  'lunge_static', 'lunge_lateral', 'sit_to_stand', 'hollow_regressed']);
export function allowHomeExercise(exercise: CatalogExercise): boolean { return allowed.has(exercise.id); }

export function protectedDay(s: Session): boolean {
  return hasActivity(s) || s.manuallyEdited === true || s.planner?.locked === true || Boolean(s.metrics || s.checkin ||
    s.exerciseLog?.length || Object.keys(s.completed).length || Object.values(s.setLogs ?? {}).some(sets => sets.length) ||
    s.extras.length || Object.keys(s.replacements).length);
}
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + days); return isoDate(d);
}
function previousHomeSuggestion(s: Session): boolean {
  return Boolean(s.programTitle?.startsWith('Viaje · Semana con bandas') && !protectedDay(s));
}

function refreshCalfCoverage(data: AppData, today: string): AppData {
  const sessions = { ...data.sessions };
  let changed = false;
  for (const s of Object.values(sessions)) {
    if (s.date < today || protectedDay(s) || homeRoutineDay(s)?.label !== 'Piernas y estabilidad' || !s.selectedExercises?.includes('standing_calf_raise')) continue;
    const start = new Date(`${s.date}T12:00:00`);
    start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    const alreadyDone = Object.values(sessions).some(other => other.date >= isoDate(start) && other.date < s.date && completedIds(other).includes('standing_calf_raise'));
    if (!alreadyDone) continue;
    sessions[s.date] = { ...s, selectedExercises: s.selectedExercises.map(id => id === 'standing_calf_raise' ? 'glute_bridge' : id) };
    changed = true;
  }
  return changed ? { ...data, sessions } : data;
}

/** Deliver only into unstarted slots; missed calendar days never count as work. */
export function applyHomeRoutine(data: AppData, today: string): AppData {
  if (today < HOME_ROUTINE_START) return data;
  const revision = data.plan.routineRevision ?? '';
  if (/^\d{4}-\d{2}-\d{2}/.test(revision) && (revision.slice(0, 10) > HOME_ROUTINE_START || (revision.startsWith(`${HOME_ROUTINE_START}-`) && revision !== HOME_ROUTINE_ID))) return data;
  if (revision === HOME_ROUTINE_ID) return refreshCalfCoverage(rollHomeRoutine(data, today), today);
  if (today > '2026-12-15') return data;
  const sessions = { ...data.sessions };
  for (const [date, s] of Object.entries(sessions)) if (date >= today && (previousHomeSuggestion(s) || isUntouchedAutomaticDraft(s))) delete sessions[date];
  let next = today, previousTemplateDate: string | undefined;
  let firstDate = today;
  for (const d of HOME_DAYS) {
    if (previousTemplateDate) {
      const gap = Math.round((new Date(`${d.date}T12:00:00`).getTime() - new Date(`${previousTemplateDate}T12:00:00`).getTime()) / 86400000);
      next = addDays(next, Math.max(1, gap));
    } else if (next < d.date) next = d.date;
    while (sessions[next] && (protectedDay(sessions[next]) || sessions[next].selectedExercises !== undefined || sessions[next].programmed !== undefined)) next = addDays(next, 1);
    if (!previousTemplateDate) firstDate = next;
    sessions[next] = { ...createSession(next), groups: [...d.groups], mode: 'mix', format: 'ext',
      selectedExercises: [...d.ids], programTitle: `${HOME_ROUTINE_TITLE} · ${d.label}` };
    previousTemplateDate = d.date;
  }
  return refreshCalfCoverage({ ...data, sessions, plan: { ...data.plan, routineRevision: HOME_ROUTINE_ID, reviewedWeek: '2026-12-07',
    week: `Desde el ${Number(firstDate.slice(8))} dic`, focus: 'Fuerza con tus pesas y bandas', secondary: 'Cinco bloques en orden',
    objective: 'Sesiones de aproximadamente 30–35 minutos con duración desglosada. Cuatro bloques cubren los grupos principales; el quinto añade espalda con pesas, hombros y core. Conservá los descansos entre sesiones y continuá con la pendiente si se pasa un día.',
    notes: 'Sin banco, máquinas ni anclajes externos. Cinco minutos de entrada en calor. Principales: 2–3 repeticiones en reserva; complementos: 3–4. No se fijan kilos ni aumentos automáticos.' } }, today);
}

function rollHomeRoutine(data: AppData, today: string): AppData {
  const pending = Object.values(data.sessions).filter(s => homeRoutineDay(s) && !protectedDay(s)).sort((a, b) => a.date.localeCompare(b.date));
  if (!pending.some(s => s.date < today)) return data;
  const sessions = { ...data.sessions };
  for (const s of pending) delete sessions[s.date];
  let date = today, previousDate: string | undefined;
  for (const s of pending) {
    if (previousDate) {
      const gap = Math.round((new Date(`${s.date}T12:00:00`).getTime() - new Date(`${previousDate}T12:00:00`).getTime()) / 86400000);
      date = addDays(date, Math.max(1, gap));
    }
    while (sessions[date]) date = addDays(date, 1);
    sessions[date] = date === s.date ? s : { ...s, date }; previousDate = s.date;
  }
  return { ...data, sessions };
}
