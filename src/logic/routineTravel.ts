import type { AppData } from '../db/bootstrap';
import type { GroupId, Session } from '../db/schema';
import { CATALOG } from '../data/exercises';
import { activityGroups, completedIds, hasActivity } from './activity';
import { isUntouchedAutomaticDraft } from './pendingCorePreferences';
import { buildExerciseList, createSession, isoDate } from './session';

const PREVIOUS_TRAVEL_ID = '2026-11-30-bandas-r1';
const FIVE_DAY_TRAVEL_ID = '2026-11-30-bandas-r2';
const TWO_NEW_BANDS_TRAVEL_ID = '2026-11-30-bandas-r3';
const BACK_AND_CHEST_TRAVEL_ID = '2026-11-30-bandas-r4';
const REQUESTED_EXERCISES_TRAVEL_ID = '2026-11-30-bandas-r5';
const PENDING_SLOTS_TRAVEL_ID = '2026-11-30-bandas-r6';
const AUTOMATIC_HOME_TRAVEL_ID = '2026-11-30-bandas-r7';
const BICEPS_PRIORITY_TRAVEL_ID = '2026-11-30-bandas-r8';
export const TRAVEL_ID = '2026-11-30-bandas-r9';
export const TRAVEL_START = '2026-11-30';
export const TRAVEL_END = '2026-12-06';
const HOME_OBJECTIVE = 'Cinco sesiones de 30–35 min con tus pesas y bandas. Hoy abre automáticamente el siguiente bloque pendiente, sin banco ni máquinas. Los días realizados se conservan.';

export function isTravelWeek(date: string) {
  return date >= TRAVEL_START && date <= TRAVEL_END;
}
type TravelDay = { date: string; label: string; groups: GroupId[]; ids: string[]; gym: string; home?: { base: string; kettlebell: string } };

const MONDAY_TRAVEL = {
  date: TRAVEL_START, label: 'Espalda y pecho', groups: ['espalda', 'pecho'] satisfies GroupId[],
  ids: ['band_row', 'band_press', 'pull_apart_back', 'pushup'], gym: 'chest_supported_db_row',
  home: { base: 'band_row', kettlebell: 'supported_kettlebell_row' },
} satisfies TravelDay;
export const TRAVEL_DAYS: TravelDay[] = [
  MONDAY_TRAVEL,
  { date: '2026-12-01', label: 'Piernas y core', groups: ['pierna', 'core'],
    ids: ['banded_squat_lateral_leg', 'quadruped_kickback', 'standing_calf_raise', 'hams_bridge_steps', 'dead_bug'], gym: 'leg_press_incline',
    home: { base: 'banded_squat_lateral_leg', kettlebell: 'kettlebell_sit_to_stand' } },
  { date: '2026-12-03', label: 'Pecho, hombros y tríceps', groups: ['pecho', 'hombro'],
    ids: ['band_press', 'band_sh_press', 'pushup', 'lat_raise_band', 'close_band'], gym: 'dumbbell_floor_press' },
  { date: '2026-12-04', label: 'Espalda y bíceps', groups: ['espalda', 'bicep'],
    ids: ['band_row', 'hammer_band', 'pull_apart_back', 'alt_curl_band'], gym: 'cable_low_row' },
  { date: '2026-12-06', label: 'Piernas y estabilidad', groups: ['pierna', 'core'],
    ids: ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'side_plank', 'flutter_kicks'], gym: 'lying_leg_curl' },
];

// Remaining home blocks after the first upper day: shoulders and arms first,
// then the second leg day, then the next chest/back session with triceps.
const HOME_ARMS: typeof TRAVEL_DAYS[number] = {
  ...TRAVEL_DAYS[2], label: 'Hombros y bíceps', groups: ['hombro', 'bicep'],
  ids: ['band_sh_press', 'hammer_band', 'lat_raise_band', 'alt_curl_band'],
};
const HOME_UPPER: typeof TRAVEL_DAYS[number] = {
  ...MONDAY_TRAVEL, label: 'Pecho, espalda y tríceps', groups: ['pecho', 'espalda'],
  ids: ['band_press', 'band_row', 'pushup', 'pull_apart_back', 'close_band'],
};

// Frozen r3/r4 bases identify application-created selections and retain the
// prescriptions of recorded/manual sessions when the current bases change.
const LEGACY_TRAVEL_IDS: Record<string, string[]> = {
  'Espalda y pecho': ['band_row', 'band_press', 'pull_apart_back', 'incline_pushup'],
  'Piernas y core': ['sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'seated_band_leg_curl', 'dead_bug'],
  'Pecho, hombros y tríceps': ['band_press', 'band_sh_press', 'incline_pushup', 'lat_raise_band', 'pressdown_band'],
  'Espalda y bíceps': ['supine_row_band', 'hammer_band', 'face_pull', 'supine_band_pullover', 'alt_curl_band'],
  'Piernas y estabilidad': ['lunge_back_assist', 'glute_bridge', 'standing_calf_raise', 'pallof', 'bird_dog'],
};

const TRAVEL_VARIANTS: Record<string, { id: string; label: string }[][]> = {
  'Piernas y core': [
    [
      { id: 'single_leg_hip_thrust', label: 'Single leg hip thrust' },
      { id: 'quadruped_kickback', label: 'Quadruped kickback' },
      { id: 'glute_bridge', label: 'Puente de glúteos' },
    ],
    [
      { id: 'seated_band_leg_curl', label: 'Curl de isquios sentado con banda' },
      { id: 'hams_bridge_steps', label: 'Hams bridge steps' },
    ],
  ],
  'Piernas y estabilidad': [[
    { id: 'flutter_kicks', label: 'Flutter kicks' },
    { id: 'side_kick_through', label: 'Side kick through' },
    { id: 'bumper_dead_bug', label: 'Bumper dead bug' },
    { id: 'alt_tuck_ups', label: 'Alt tuck ups' },
    { id: 'dead_bug', label: 'Dead Bug' },
  ]],
};

export const TRAVEL_TITLE = 'Viaje · Semana con bandas';
export const TRAVEL_RULE = 'Hacé 4–5 minutos de entrada en calor y una serie fácil para probar. En los ejercicios de tres series, terminá cada serie con 2–3 repeticiones en reserva si el movimiento se siente bien. En los otros dejá 3–4. Si aumenta el dolor durante la sesión o quedás peor al día siguiente, bajá la tensión o el recorrido y omití el ejercicio si sigue molestando. Revisá el estado de la banda y que quede bien sujeta antes de empezar.';

export function travelDayFor(session: Session) {
  if (session.programTitle === travelTitle('Remo, pecho y core')) return MONDAY_TRAVEL;
  return [HOME_ARMS, HOME_UPPER, ...TRAVEL_DAYS].find(day => session.programTitle === travelTitle(day.label));
}

function travelTitle(label: string) {
  return `${TRAVEL_TITLE} · ${label}`;
}

/** Alternatives replace the same slot; they do not add work to the session. */
export function travelExerciseVariants(session: Session, id: string): { id: string; label: string }[] {
  const day = travelDayFor(session);
  return day ? TRAVEL_VARIANTS[day.label]?.find(family => family.some(option => option.id === id)) ?? [] : [];
}

function travelIds(day: typeof TRAVEL_DAYS[number]): Set<string> {
  return new Set([
    ...day.ids, ...(LEGACY_TRAVEL_IDS[day.label] ?? []),
    ...(FIVE_DAY_TRAVEL_IDS[day.label] ?? []),
    ...(TRAVEL_VARIANTS[day.label] ?? []).flatMap(family => family.map(option => option.id)),
    day.gym, ...(day.home ? [day.home.kettlebell] : []),
  ]);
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
  if (!travelIds(day).has(id)) return undefined;
  const main = day.home?.kettlebell === id || ((LEGACY_TRAVEL_IDS[day.label] ?? []).slice(0, 2).includes(baseId) || day.ids.slice(0, 2).includes(baseId));
  const requested: Record<string, { sets: string; reps: string; rest: string; instruction: string }> = {
    banded_squat_lateral_leg: { sets: '3', reps: '6–8 c/lado', rest: '75–90s',
      instruction: 'Minibanda por encima de las rodillas: una sentadilla y una elevación lateral cuentan como una repetición de ese lado. Alterná sin inclinar el tronco. Si no tenés minibanda, elegí la variante con pesa rusa o sentarte y levantarte de una silla firme.' },
    single_leg_hip_thrust: { sets: '3', reps: '8–10 c/lado', rest: '75–90s',
      instruction: 'Usá un banco firme que no se deslice y empezá sin carga. Si no tenés ese apoyo o no mantenés la pelvis nivelada, reemplazá este ejercicio por Quadruped kickback o el puente bilateral, sin sumarlos.' },
    split_stance_deadlift: { sets: '3', reps: '8–10 c/lado', rest: '75–90s',
      instruction: 'Ensayá primero sin carga: pie trasero en punta como apoyo y peso sobre la pierna delantera. Si tenés una pesa rusa disponible y controlás la bisagra, sostené una liviana con ambas manos cerca del cuerpo. No hace falta bajar hasta el suelo.' },
    flutter_kicks: { sets: '2', reps: '15–20s', rest: '60s',
      instruction: 'Patadas pequeñas, con las piernas a una altura que permita mantener la pelvis quieta. Podés cambiar este único ejercicio de core por otra variante; no se suman todas. Dead Bug es la alternativa más simple.' },
    quadruped_kickback: { sets: '2', reps: '10–12 c/lado', rest: '45–60s',
      instruction: 'Alternativa sin banco al empuje de cadera: rodilla flexionada y pelvis quieta. Reemplaza el ejercicio de glúteos de este bloque; no agrega otras series.' },
    hams_bridge_steps: { sets: '2', reps: '4–6 idas y vueltas', rest: '75s',
      instruction: 'Alternativa al curl de isquios con banda. Una salida con pasos cortos de talón y su regreso cuentan como una repetición. Acortá la distancia antes de que caiga la pelvis.' },
    side_kick_through: { sets: '2', reps: '4–6 c/lado', rest: '60–75s',
      instruction: 'Opción avanzada para reemplazar Flutter kicks, no para sumarla. Probá lento el cambio de apoyos y el giro con el pie pivotando. Si no controlás el regreso, elegí Dead Bug.' },
    bumper_dead_bug: { sets: '2', reps: '6–8', rest: '60–75s',
      instruction: 'Opción avanzada con un disco que puedas sujetar firmemente. Brazos y piernas juntas se alejan y regresan con recorrido corto, sin arquear la espalda. Reemplaza Flutter kicks; si no tenés disco o perdés la postura, elegí Dead Bug.' },
    alt_tuck_ups: { sets: '2', reps: '6–8 c/lado', rest: '60–75s',
      instruction: 'Opción avanzada con flexión del tronco, para reemplazar Flutter kicks. Elegila solo si tolerás ese movimiento y podés bajar despacio sin impulso; si no, usá Dead Bug.' },
  };
  if (requested[id]) return requested[id];
  const reps: Record<string, string> = {
    alt_curl_band: '10–12 c/lado',
    side_plank: '15–25s c/lado', close_band: '10–15', seated_band_leg_curl: '10–15 c/lado', pallof: '8–10 c/lado', dead_bug: '6–8 c/lado', bird_dog: '6–8 c/lado',
    supported_kettlebell_row: '8–12 c/lado', kettlebell_sit_to_stand: '8–12',
    standing_calf_raise: '12–15', sit_to_stand: '8–12', incline_pushup: '8–12',
    pull_apart_back: '12–15', face_pull: '12–15', lat_raise_band: '12–15',
  };
  const instructions: Record<string, string> = {
    band_row: 'Sentate en el suelo y pasá la banda por las plantas de los pies, con calzado y sin soltarla hacia la cara. Remá sin balancear el torso; no requiere banco ni un anclaje de gimnasio.',
    close_band: 'Pasá la banda por la espalda y empujá al frente con las manos cercanas y los codos junto al cuerpo. La banda se sostiene con el cuerpo, sin polea ni anclaje alto.',
    side_plank: 'Apoyá el antebrazo bajo el hombro y empezá con las rodillas flexionadas si necesitás una palanca corta. Mantené la pelvis alineada y respiraciones tranquilas.',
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

const FIVE_DAY_TRAVEL_IDS: Record<string, string[]> = {
  'Piernas y core': ['sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'tke', 'dead_bug'],
  'Espalda y bíceps': ['supine_row_band', 'hammer_band', 'face_pull', 'pull_apart_back', 'alt_curl_band'],
};

function updateFiveDayTravel(data: AppData) {
  const sessions = { ...data.sessions };
  for (const session of Object.values(sessions)) {
    const day = travelDayFor(session);
    const previousIds = day && FIVE_DAY_TRAVEL_IDS[day.label];
    if (!day || !previousIds || hasSessionRecord(session) || session.manuallyEdited ||
        session.programmed !== undefined || session.exerciseLog?.length ||
        session.extras.length || Object.keys(session.replacements).length ||
        Object.keys(session.completed).length || Object.keys(session.setLogs ?? {}).length || session.planner ||
        session.trainingCaloriesIncludeAerobic !== undefined || session.mode !== 'mix' || session.format !== 'ext' ||
        session.groups.join(',') !== day.groups.join(',')) continue;
    if (session.selectedExercises?.length !== previousIds.length ||
        !previousIds.every((id, index) => session.selectedExercises?.[index] === id)) continue;
    sessions[session.date] = { ...session, selectedExercises: [...LEGACY_TRAVEL_IDS[day.label]] };
  }
  return { ...data, sessions, plan: { ...data.plan, routineRevision: TRAVEL_ID } };
}

/** Recognize published slots without reintroducing deliberately removed ones. */
function isLegacyTravelSelection(ids: string[], day: typeof TRAVEL_DAYS[number]): boolean {
  const slots = day.label === 'Piernas y core'
    ? [
      ['sit_to_stand', 'kettlebell_sit_to_stand', 'banded_squat_lateral_leg'],
      ['glute_bridge', 'single_leg_hip_thrust', 'quadruped_kickback'], ['standing_calf_raise'], ['seated_band_leg_curl', 'hams_bridge_steps'], ['dead_bug'],
    ]
    : [
      ['lunge_back_assist'], ['glute_bridge', 'split_stance_deadlift'], ['standing_calf_raise'],
      ['pallof'], ['bird_dog', 'flutter_kicks'],
    ];
  if (new Set(ids).size !== ids.length) return false;
  let previous = -1;
  for (const id of ids) {
    if (id === day.gym) continue;
    const slot = slots.findIndex(options => options.includes(id));
    if (slot === -1 || slot <= previous) return false;
    previous = slot;
  }
  return true;
}

/** Repair known legacy slots; unrelated choices and all recorded data stay intact. */
function updateRequestedTravel(data: AppData, today: string): AppData {
  const sessions = { ...data.sessions };
  const all = { ...CATALOG, ...data.custom };
  let changed = false;
  for (const session of Object.values(sessions)) {
    if (session.date < today || session.saved || session.planner?.locked || session.programmed !== undefined ||
        session.selectedExercises === undefined) continue;
    const ids = buildExerciseList(session, all, data.sessions, new Date(`${today}T12:00:00`)).map(entry => entry.id);
    let day = travelDayFor(session);
    // The user's legacy kettlebell selection can predate the travel title.
    // Its four-leg fingerprint is deliberately narrower than a generic leg day.
    if (!day && session.date === today && session.programTitle === undefined && session.groups.includes('pierna') &&
        ['kettlebell_sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'seated_band_leg_curl'].every(id => ids.includes(id))) {
      day = TRAVEL_DAYS.find(candidate => candidate.label === 'Piernas y core');
    }
    if (!day || !['Piernas y core', 'Piernas y estabilidad'].includes(day.label)) continue;
    // The old sit-to-stand → kettlebell swap is known. New-base replacements
    // are intentional choices/regressions and must never be repaired away.
    if (Object.entries(session.replacements).some(([from, to]) =>
      from !== 'sit_to_stand' || to !== 'kettlebell_sit_to_stand') ||
      session.extras.some(id => id !== day.gym) || !isLegacyTravelSelection(ids, day)) continue;
    const recorded = new Set([
      ...completedIds(session),
      ...Object.entries(session.setLogs ?? {}).filter(([, sets]) => sets.length > 0).map(([id]) => id),
    ]);
    const replacements: Record<string, string> = day.label === 'Piernas y core'
      ? { sit_to_stand: 'banded_squat_lateral_leg', glute_bridge: 'quadruped_kickback', single_leg_hip_thrust: 'quadruped_kickback', seated_band_leg_curl: 'hams_bridge_steps' }
      : { glute_bridge: 'split_stance_deadlift', bird_dog: 'flutter_kicks' };
    const selectedExercises = ids.map(id => recorded.has(id) ? id : replacements[id] ?? id);
    if (selectedExercises.every((id, index) => id === ids[index])) continue;
    const programTitle = session.programTitle === undefined && session.groups.join(',') === day.groups.join(',')
      ? travelTitle(day.label) : session.programTitle;
    sessions[session.date] = { ...session, selectedExercises, programTitle };
    changed = true;
  }
  return changed || data.plan.routineRevision !== TRAVEL_ID
    ? { ...data, sessions, plan: { ...data.plan, routineRevision: TRAVEL_ID, ...(data.plan.objective.includes('Si hay gimnasio') ? { objective: HOME_OBJECTIVE } : {}) } }
    : data;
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


export function isHomeTravelRoutine(data: AppData): boolean {
  return data.plan.routineRevision?.startsWith('2026-11-30-bandas-r') ?? false;
}

export function hasRecordedTravelWork(session: Session): boolean {
  return session.saved || completedIds(session).length > 0 || Boolean(session.planner?.locked) ||
    Object.values(session.setLogs ?? {}).some(sets => sets.length > 0);
}

function hasTravelEdits(session: Session): boolean {
  return Boolean(session.manuallyEdited || session.programmed !== undefined || session.exerciseLog?.length ||
    Object.keys(session.completed).length || Object.keys(session.setLogs ?? {}).length ||
    session.extras.length || Object.keys(session.replacements).length);
}

/** Keep the confirmed equipment in pending blocks, without changing performed work. */
function useHomeEquipment(data: AppData, today: string): AppData {
  const sessions = { ...data.sessions };
  let changed = false;
  for (const session of Object.values(sessions)) {
    const day = travelDayFor(session);
    if (!day || session.date < today || hasRecordedTravelWork(session) || hasTravelEdits(session)) continue;
    const ids = session.selectedExercises;
    const previousRequested: Record<string, string[]> = {
      'Piernas y core': ['banded_squat_lateral_leg', 'single_leg_hip_thrust', 'standing_calf_raise', 'seated_band_leg_curl', 'dead_bug'],
      'Piernas y estabilidad': ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'pallof', 'flutter_kicks'],
    };
    const candidates = [LEGACY_TRAVEL_IDS[day.label], previousRequested[day.label]].filter(Boolean);
    if (!ids || !candidates.some(previous => ids.length === previous.length && ids.every((id, index) => id === previous[index]))) continue;
    const selectedExercises = [...day.ids];
    if (selectedExercises.length === ids.length && selectedExercises.every((id, index) => id === ids[index])) continue;
    sessions[session.date] = { ...session, selectedExercises };
    changed = true;
  }
  return changed ? { ...data, sessions } : data;
}

/** Reshape the remaining intact blocks after completed chest and back work.
 * Only actual activity this week counts; titles and pending selections do not.
 * Swap only intact application blocks, retaining every manual/started date.
 */
function arrangePendingHomeFromHistory(data: AppData, today: string): AppData {
  const monday = new Date(`${today}T12:00:00`);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const start = isoDate(monday);
  const all = { ...CATALOG, ...data.custom };
  const performed = new Set(Object.values(data.sessions).flatMap(session =>
    session.date >= start && session.date < today ? activityGroups(session, all) : []));
  if (!performed.has('pecho') || !performed.has('espalda') || performed.has('bicep') || performed.has('hombro')) return data;

  const pending = Object.values(data.sessions).filter(session => {
    const day = travelDayFor(session);
    return session.date >= today && day && !hasSessionRecord(session) && !hasTravelEdits(session) &&
      session.selectedExercises?.length === day.ids.length &&
      session.selectedExercises.every((id, index) => id === day.ids[index]);
  }).sort((a, b) => a.date.localeCompare(b.date));
  const chest = pending.find(session => travelDayFor(session)?.label === 'Pecho, hombros y tríceps');
  const biceps = pending.find(session => travelDayFor(session)?.label === 'Espalda y bíceps');
  const legs = pending.find(session => travelDayFor(session)?.label === 'Piernas y estabilidad');
  // Transform the complete remaining sequence atomically. Manual or started
  // blocks cannot be used as empty slots or duplicated by a partial repair.
  if (!chest || !biceps || !legs) return data;
  const slots = [chest, biceps, legs].sort((a, b) => a.date.localeCompare(b.date));
  const days = [HOME_ARMS, TRAVEL_DAYS[4], HOME_UPPER];
  const sessions = { ...data.sessions };
  for (const [index, slot] of slots.entries()) {
    const day = days[index];
    sessions[slot.date] = { ...slot, groups: [...day.groups], selectedExercises: [...day.ids], programTitle: travelTitle(day.label) };
  }
  return { ...data, sessions };
}

/** Open the specific home routine automatically, including on days left blank by the old calendar. */
export function prepareHomeTravelToday(data: AppData, today: string): AppData {
  if (!isHomeTravelRoutine(data) || today < TRAVEL_START) return data;
  data = arrangePendingHomeFromHistory(useHomeEquipment(data, today), today);
  const obsolete = Object.values(data.sessions).filter(session => session.date >= today && session.date <= TRAVEL_END && isUntouchedAutomaticDraft(session));
  if (obsolete.length) {
    const sessions = { ...data.sessions };
    for (const session of obsolete) delete sessions[session.date];
    data = { ...data, sessions };
  }
  const existing = data.sessions[today];
  if (existing && (travelDayFor(existing) || hasRecordedTravelWork(existing) ||
      (hasTravelEdits(existing) && !isUntouchedAutomaticDraft(existing)))) return data;
  const pending = Object.values(data.sessions)
    .filter(session => travelDayFor(session) && !hasSessionRecord(session) && (session.date < today || !hasTravelEdits(session)))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!pending.length) return data;
  const sessions = { ...data.sessions };
  for (const session of pending) delete sessions[session.date];
  let date = today;
  for (const pendingSession of pending) {
    while (sessions[date] && date !== today && !isUntouchedAutomaticDraft(sessions[date])) date = nextDate(date);
    const moved = pendingSession.date === date ? pendingSession : { ...pendingSession, date };
    sessions[date] = date === today && existing ? {
      ...existing, ...moved,
      metrics: existing.metrics, checkin: existing.checkin,
      ...(existing.gymMinutes !== undefined ? { gymMinutes: existing.gymMinutes } : {}),
      ...(existing.trainingCalories !== undefined ? { trainingCalories: existing.trainingCalories } : {}),
      ...(existing.aerobicActivities ? { aerobicActivities: existing.aerobicActivities } : {}),
    } : moved;
    date = nextDate(date);
  }
  return { ...data, sessions };
}

export function applyTravelRoutine(data: AppData, today: string, force = false): AppData {
  const revision = data.plan.routineRevision ?? '';
  if (revision === FIVE_DAY_TRAVEL_ID) {
    return prepareHomeTravelToday(reconcileTravelDrafts(updateRequestedTravel(updateMondayTravel(updateFiveDayTravel(data)), today), today), today);
  }
  if (revision === TWO_NEW_BANDS_TRAVEL_ID) return prepareHomeTravelToday(reconcileTravelDrafts(updateRequestedTravel(updateMondayTravel(data), today), today), today);
  if ([BACK_AND_CHEST_TRAVEL_ID, REQUESTED_EXERCISES_TRAVEL_ID, PENDING_SLOTS_TRAVEL_ID, AUTOMATIC_HOME_TRAVEL_ID, BICEPS_PRIORITY_TRAVEL_ID, TRAVEL_ID].includes(revision)) {
    return prepareHomeTravelToday(reconcileTravelDrafts(updateRequestedTravel(data, today), today), today);
  }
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
      objective: HOME_OBJECTIVE,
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
  if (!day || hasSessionRecord(session)) return false;
  const baseIds = new Set([
    ...day.ids,
    ...(TRAVEL_VARIANTS[day.label] ?? []).flatMap(family => family.map(option => option.id)),
    ...(day.home ? [day.home.kettlebell] : []),
  ]);
  return Boolean(session.selectedExercises?.some(id => !baseIds.has(id)));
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
  if (!day) return data;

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
    .filter(session => session.date !== keepDate && travelDayFor(session) && !hasSessionRecord(session) && (session.date < today || !hasTravelEdits(session)))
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
