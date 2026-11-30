import type { AppData } from '../db/bootstrap';
import type { GroupId, Session } from '../db/schema';
import { hasActivity } from './activity';
import { isUntouchedAutomaticDraft } from './pendingCorePreferences';
import { createSession, isoDate } from './session';

const PREVIOUS_TRAVEL_ID = '2026-11-30-bandas-r1';
const FIVE_DAY_TRAVEL_ID = '2026-11-30-bandas-r2';
const TWO_NEW_BANDS_TRAVEL_ID = '2026-11-30-bandas-r3';
export const TRAVEL_ID = '2026-11-30-bandas-r4';
export const TRAVEL_START = '2026-11-30';
export const TRAVEL_END = '2026-12-06';

export function isTravelWeek(date: string) {
  return date >= TRAVEL_START && date <= TRAVEL_END;
}
const MONDAY_TRAVEL = {
  date: TRAVEL_START, label: 'Espalda y pecho', groups: ['espalda', 'pecho'] satisfies GroupId[],
  ids: ['band_row', 'band_press', 'pull_apart_back', 'incline_pushup'], gym: 'chest_supported_db_row',
  home: { base: 'band_row', kettlebell: 'supported_kettlebell_row' },
};
export const TRAVEL_DAYS = [
  MONDAY_TRAVEL,
  { date: '2026-12-01', label: 'Piernas y core', groups: ['pierna', 'core'],
    ids: ['sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'seated_band_leg_curl', 'dead_bug'], gym: 'leg_press_incline',
    home: { base: 'sit_to_stand', kettlebell: 'kettlebell_sit_to_stand' } },
  { date: '2026-12-03', label: 'Pecho, hombros y tríceps', groups: ['pecho', 'hombro'],
    ids: ['band_press', 'band_sh_press', 'incline_pushup', 'lat_raise_band', 'pressdown_band'], gym: 'dumbbell_floor_press' },
  { date: '2026-12-04', label: 'Espalda y bíceps', groups: ['espalda', 'bicep'],
    ids: ['supine_row_band', 'hammer_band', 'face_pull', 'supine_band_pullover', 'alt_curl_band'], gym: 'cable_low_row' },
  { date: '2026-12-06', label: 'Piernas y estabilidad', groups: ['pierna', 'core'],
    ids: ['lunge_back_assist', 'glute_bridge', 'standing_calf_raise', 'pallof', 'bird_dog'], gym: 'lying_leg_curl' },
] satisfies { date: string; label: string; groups: GroupId[]; ids: string[]; gym: string; home?: { base: string; kettlebell: string } }[];

export const TRAVEL_TITLE = 'Viaje · Semana con bandas';
export const TRAVEL_RULE = 'Hacé 4–5 minutos de entrada en calor y una serie fácil para probar. En los ejercicios de tres series, terminá cada serie con 2–3 repeticiones en reserva si el movimiento se siente bien. En los otros dejá 3–4. Si aumenta el dolor durante la sesión o quedás peor al día siguiente, bajá la tensión o el recorrido y omití el ejercicio si sigue molestando. Usá un anclaje firme y una banda en buen estado.';

export function travelDayFor(session: Session) {
  if (session.programTitle === travelTitle('Remo, pecho y core')) return MONDAY_TRAVEL;
  return TRAVEL_DAYS.find(day => session.programTitle === travelTitle(day.label));
}

function travelTitle(label: string) {
  return `${TRAVEL_TITLE} · ${label}`;
}

function createTravelSession(date: string, day: typeof TRAVEL_DAYS[number]): Session {
  return {
    ...createSession(date), mode: 'mix', format: 'ext',
    groups: [...day.groups], selectedExercises: [...day.ids], programTitle: travelTitle(day.label),
  };
}

export function travelPrescription(session: Session, id: string) {
  const day = travelDayFor(session);
  if (!day) return undefined;
  const baseId = day.home?.kettlebell === id ? day.home.base : id;
  if (!day.ids.includes(baseId) && day.gym !== id) return undefined;
  const main = day.ids.slice(0, 2).includes(baseId);
  const reps: Record<string, string> = {
    seated_band_leg_curl: '10–15 c/lado', pallof: '8–10 c/lado', dead_bug: '6–8 c/lado', bird_dog: '6–8 c/lado',
    supported_kettlebell_row: '8–12 c/lado', kettlebell_sit_to_stand: '8–12',
    standing_calf_raise: '12–15', sit_to_stand: '8–12', incline_pushup: '8–12',
    pull_apart_back: '12–15', face_pull: '12–15', lat_raise_band: '12–15',
  };
  const instructions: Record<string, string> = {
    glute_bridge: 'Si tenés una minibanda, ponela por encima de las rodillas y mantené una presión suave hacia afuera durante el puente. Terminá con las costillas quietas y sin arquear la espalda.',
    sit_to_stand: 'Usá una silla firme. Ajustá la altura y el recorrido a lo que tolere la rodilla. Bajá en 2–3 segundos.',
    lunge_back_assist: 'Sujetate de un apoyo fijo y usá un paso y recorrido cómodos. Si la rodilla molesta, cambiá por sentarte y levantarte de una silla firme.',
    seated_band_leg_curl: 'Si el anclaje bajo queda firme, hacé 2 series por pierna. Conservá el muslo apoyado y la pelvis quieta.',
    supine_band_pullover: 'Probá con tensión moderada y un recorrido cómodo del hombro. Si el anclaje queda alto o el movimiento molesta, podés hacer el remo con banda habitual.',
    supported_kettlebell_row: 'Usá una sola pesa rusa y apoyá la mano libre en una superficie firme. Empezá por la más liviana. Si el torso gira o la espalda limita la serie, volvé al remo con banda.',
    kettlebell_sit_to_stand: 'Probá primero sin carga. Si la rodilla tolera el recorrido, sostené una pesa rusa cerca del pecho con las dos manos y bajá despacio hacia una silla firme.',
    leg_press_incline: 'Empezá liviano, con un recorrido cómodo y la pelvis apoyada.',
  };
  return {
    sets: main ? '3' : '2',
    reps: reps[id] ?? (id === day.gym ? '8–12' : '10–15'),
    rest: main || id === day.gym ? '75–90s' : '45–60s',
    instruction: instructions[id],
  };
}

function hasSessionRecord(session: Session) {
  return hasActivity(session) || Boolean(session.metrics || session.checkin || session.planner?.locked ||
    Object.values(session.setLogs ?? {}).some(sets => sets.length));
}

function occupied(session: Session) {
  return hasSessionRecord(session) || session.manuallyEdited || session.selectedExercises !== undefined ||
    Boolean(session.exerciseLog?.length || Object.keys(session.replacements).length || session.extras.length ||
      (session.programmed?.length && session.planner?.source !== 'adaptive' && !isUntouchedAutomaticDraft(session)));
}

const previousTitles = [
  'Lunes · Remo, pecho y core', 'Miércoles · Piernas, hombros y core',
  'Viernes · Espalda, pecho y tríceps', 'Domingo · Opcional suave',
].map(travelTitle);
const previousIndices = [0, 1, 3, 4];

const exerciseUpdates: Record<string, { previous: string; replacement: string }> = {
  'Piernas y core': { previous: 'tke', replacement: 'seated_band_leg_curl' },
  'Espalda y bíceps': { previous: 'pull_apart_back', replacement: 'supine_band_pullover' },
};

function updateFiveDayTravel(data: AppData) {
  const sessions = { ...data.sessions };
  for (const session of Object.values(sessions)) {
    const day = travelDayFor(session);
    const update = day && exerciseUpdates[day.label];
    if (!day || !update || hasSessionRecord(session) || session.manuallyEdited ||
        session.programmed?.length || session.exerciseLog?.length ||
        session.extras.length || Object.keys(session.replacements).length) continue;
    const previousIds = day.ids.map(id => id === update.replacement ? update.previous : id);
    if (session.selectedExercises?.length !== previousIds.length ||
        !previousIds.every((id, index) => session.selectedExercises?.[index] === id)) continue;
    sessions[session.date] = { ...session, selectedExercises: [...day.ids] };
  }
  return { ...data, sessions, plan: { ...data.plan, routineRevision: TRAVEL_ID } };
}

function updateMondayTravel(data: AppData) {
  const monday = MONDAY_TRAVEL;
  const sessions = { ...data.sessions };
  for (const session of Object.values(sessions)) {
    if (session.programTitle !== travelTitle('Remo, pecho y core') || hasSessionRecord(session)) continue;
    const ids = session.selectedExercises ?? [];
    const row = ids.includes(monday.home.kettlebell) ? monday.home.kettlebell : monday.home.base;
    const hadGym = ids.includes(monday.gym);
    const previous = [row, 'band_press', 'curl_band', 'pallof', 'pull_apart_back', ...(hadGym ? [monday.gym] : [])];
    if (ids.length !== previous.length || !previous.every((id, index) => ids[index] === id)) continue;
    const selectedExercises = monday.ids.map(id => id === monday.home.base ? row : id);
    if (hadGym) selectedExercises.push(monday.gym);
    sessions[session.date] = {
      ...session, selectedExercises, programTitle: travelTitle(monday.label),
      exerciseLog: session.exerciseLog?.filter(entry => selectedExercises.includes(entry.id)),
    };
  }
  return { ...data, sessions, plan: { ...data.plan, routineRevision: TRAVEL_ID } };
}

export function applyTravelRoutine(data: AppData, today: string, force = false): AppData {
  const revision = data.plan.routineRevision ?? '';
  if (revision === FIVE_DAY_TRAVEL_ID) {
    return reconcileTravelDrafts(updateMondayTravel(updateFiveDayTravel(data)), today);
  }
  if (revision === TWO_NEW_BANDS_TRAVEL_ID) return reconcileTravelDrafts(updateMondayTravel(data), today);
  if (revision === TRAVEL_ID) return reconcileTravelDrafts(data, today);
  const upgrading = revision === PREVIOUS_TRAVEL_ID;
  if ((!force && !upgrading) || today < '2026-11-28' || today > TRAVEL_END ||
      (/^\d{4}-\d{2}-\d{2}/.test(revision) && revision.slice(0, 10) > TRAVEL_START)) return data;

  const sessions = { ...data.sessions };
  const retained = new Set<number>();
  if (upgrading) {
    for (const session of Object.values(sessions)) {
      const oldIndex = previousTitles.indexOf(session.programTitle ?? '');
      if (oldIndex === -1) continue;
      if (hasSessionRecord(session) || session.manuallyEdited) {
        retained.add(previousIndices[oldIndex]);
        if (session.groups.length > 2) sessions[session.date] = { ...session, groups: session.groups.slice(0, 2) };
      } else delete sessions[session.date];
    }
  }
  let date = today;
  for (const [index, day] of TRAVEL_DAYS.entries()) {
    if (retained.has(index)) continue;
    if (date < day.date) date = day.date;
    while (sessions[date] && occupied(sessions[date])) date = nextDate(date);
    sessions[date] = createTravelSession(date, day);
    date = nextDate(date);
  }
  return {
    ...data, sessions,
    plan: {
      ...data.plan, routineRevision: TRAVEL_ID, reviewedWeek: TRAVEL_START, week: '30 nov – 6 dic',
      focus: 'Mantener fuerza durante el viaje', secondary: 'Espalda · bandas · core',
      objective: 'Cinco sesiones de 30–35 min. Si se te pasa un día, las sesiones pendientes se corren en orden. Si hay gimnasio, podés sumar un ejercicio de pesas al día.',
      notes: TRAVEL_RULE,
    },
  };
}

function nextDate(date: string) {
  const day = new Date(`${date}T12:00:00`);
  day.setDate(day.getDate() + 1);
  return isoDate(day);
}

export function canRestoreBandBase(session: Session) {
  const day = travelDayFor(session);
  return Boolean(day && !hasSessionRecord(session) &&
    session.selectedExercises?.some(id => !day.ids.includes(id) && day.home?.kettlebell !== id));
}

/** Explicitly open today's due travel block, keeping a replaced draft in day revisions. */
export function useTravelBlockToday(data: AppData, today: string): AppData {
  if (data.plan.routineRevision !== TRAVEL_ID) return data;
  const existing = data.sessions[today];
  if (existing && hasSessionRecord(existing)) return data;
  if (existing) {
    const day = travelDayFor(existing);
    const previousIndex = previousTitles.indexOf(existing.programTitle ?? '');
    const reset = day && canRestoreBandBase(existing) ? day : TRAVEL_DAYS[previousIndices[previousIndex]];
    if (reset) {
      return { ...data, sessions: { ...data.sessions, [today]: createTravelSession(today, reset) } };
    }
    if (day) return data;
  }

  if (!isTravelWeek(today)) return data;
  const next = Object.values(data.sessions)
    .filter(session => session.date > today && travelDayFor(session) && !hasSessionRecord(session))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const day = next && travelDayFor(next);
  if (!day || day.date > today) return data;

  const sessions = { ...data.sessions, [today]: { ...next, date: today } };
  delete sessions[next.date];
  return { ...data, sessions };
}

/** Recover travel slots blocked by untouched automatic plans on an installed week. */
function reconcileTravelDrafts(data: AppData, today: string): AppData {
  const hasDraftConflict = TRAVEL_DAYS.some(day => {
    const session = data.sessions[day.date];
    return day.date >= today && session && isUntouchedAutomaticDraft(session);
  });
  if (!hasDraftConflict) return data;

  const pending = Object.values(data.sessions).flatMap(session => {
    const day = travelDayFor(session);
    return day && session.date >= today && !session.manuallyEdited && !hasSessionRecord(session)
      ? [{ session, target: day.date }] : [];
  }).sort((a, b) => a.target.localeCompare(b.target));
  const sessions = { ...data.sessions };
  for (const { session } of pending) delete sessions[session.date];
  let date = today;
  let changed = false;
  for (const { session, target } of pending) {
    if (date < target) date = target;
    while (sessions[date] && occupied(sessions[date])) date = nextDate(date);
    if (date !== session.date) changed = true;
    sessions[date] = date === session.date ? session : { ...session, date };
    date = nextDate(date);
  }
  return changed ? { ...data, sessions } : data;
}

/** Move only unstarted travel sessions, keeping their order and exercise choices. */
export function rollTravelSessions(data: AppData, today: string, keepDate?: string): AppData {
  if (data.plan.routineRevision !== TRAVEL_ID) return data;
  const pending = Object.values(data.sessions)
    .filter(session => session.date !== keepDate && travelDayFor(session) && !hasSessionRecord(session))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!pending.some(session => session.date < today)) return data;

  const sessions = { ...data.sessions };
  for (const session of pending) delete sessions[session.date];

  let date = today;
  for (const session of pending) {
    if (date < session.date) date = session.date;
    while (date === keepDate || (sessions[date] && occupied(sessions[date]))) date = nextDate(date);
    sessions[date] = date === session.date ? session : { ...session, date };
    date = nextDate(date);
  }
  return { ...data, sessions };
}
