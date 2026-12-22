import type { AppData } from '../db/bootstrap';
import { CATALOG } from '../data/exercises';
import { activityGroups, completedIds, exerciseKey } from './activity';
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
const original = [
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

// Keep the original titles as stable slot identifiers in existing backups.
const three = original.map((d, i) => {
  const changes: Record<string, [string, ReturnType<typeof reps>]> = {
    external_rot: ['french_press', accessory('Usá una barra EZ liviana y mantené los brazos quietos al flexionar los codos.')],
    lunge_back_assist: ['reverse_lunge_db', reps(3, 6, 6, 4, 80, 'Una mancuerna a cada lado. Alterná pasos hacia atrás sin perder el equilibrio. ' + control, 2)],
    hams_bridge_steps: ['romanian_deadlift', accessory('Mancuernas cerca de las piernas. Llevá la cadera atrás y frená antes de redondear la espalda. ' + control)],
    lying_leg_raise: ['bumper_dead_bug', reps(3, 6, 8, 5, 80, 'Disco liviano. Acortá el recorrido antes de perder el apoyo lumbar. ' + control)],
    side_plank: ['cable_pallof', reps(3, 6, 6, 4, 80, 'Polea a la altura del pecho. Alejá las manos sin dejar que el torso gire. ' + control, 2)],
    face_pull_h: ['cable_face_pull', accessory('Polea alta y cuerda. Separá los extremos al acercarlos a la cara. ' + control)],
  };
  const order = i === 1 ? [0,1,4,2,3,5,6,7] : i === 0 ? [0,1,2,3,4,6,7,5] : d.ids.map((_, n) => n);
  return day(d.date, d.label, d.groups, Object.fromEntries(order.map(n => {
    const id = d.ids[n];
    return changes[id] ?? [id, d.prescriptions[id]];
  })));
});
const prescriptions = Object.fromEntries([...original, ...three].flatMap(d => Object.entries(d.prescriptions)));
export function activeGymDay(s: Session, revision?: string) {
  const match = (revision === THREE_ID ? three : days).find(d => s.programTitle === d.label);
  return match && revision === THREE_ID ? { ...match, prescriptions } : match;
}
export function gymDay(s: Session) { return activeGymDay(s, THREE_ID) ?? activeGymDay(s, GYM_ID); }

export function applyGymRoutine(data: AppData, today: string): AppData {
  const revision = data.plan.routineRevision;
  const nextWeek = revision === THREE_ID || today >= '2026-12-19';
  const id = nextWeek ? THREE_ID : GYM_ID;
  const installed = revision === id;
  // An upgrade can first open after a missed gym visit. Carry its pending
  // block into the new sequence instead of skipping straight to today's slot.
  const carried = !installed && revision === GYM_ID ? Object.values(data.sessions).flatMap(s => {
    const old = activeGymDay(s, GYM_ID);
    return old && s.date < today && !protectedDay(s) ? [days.indexOf(old)] : [];
  }) : [];
  const carryFrom = carried.length ? Math.min(...carried) : -1;
  // Start at today's slot unless an earlier gym block is still pending.
  const templates = !nextWeek ? days : today <= three[2].date
    ? three.filter((d, index) => d.date >= today || (carryFrom >= 0 && index >= carryFrom)) : three;
  if (!installed && (today < '2026-12-17' || today > '2026-12-27' || (data.plan.routineRevision ?? '').slice(0,10) >= id.slice(0,10))) return data;
  const sessions = { ...data.sessions };
  const pending = installed
    ? Object.values(sessions).filter(s => activeGymDay(s, id) && !protectedDay(s)).sort((a,b) => a.date.localeCompare(b.date))
    : templates.map(d => ({ ...createSession(d.date), groups: [...d.groups], mode: nextWeek ? 'peso' as const : 'mix' as const, format: nextWeek ? 'long' as const : 'ext' as const,
        selectedExercises: [...d.ids], programTitle: d.label }));
  if (installed && !pending.some(s => s.date < today)) return refreshGymDays(data, today);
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
  if (installed) return refreshGymDays({ ...data, sessions }, today);
  if (nextWeek) return refreshGymDays({ ...data, sessions, plan: { ...data.plan, routineRevision: THREE_ID, reviewedWeek: '2026-12-21',
    week: '21–23 dic', focus: 'Fuerza con pesas', secondary: 'Tres sesiones de gimnasio',
    objective: 'Lunes · Pecho, hombros y tríceps. Martes · Piernas y abdomen. Miércoles · Espalda, bíceps y hombros posteriores.',
    notes: 'Cada día incluye 5 minutos de entrada en calor y 50–55 minutos de fuerza con pausas y cambios de ejercicio. Dejá 2–3 repeticiones en reserva. Podés sumar grupos y ejercicios a tu gusto.' } }, today);
  return { ...data, sessions, plan: { ...data.plan, routineRevision: GYM_ID, reviewedWeek: '2026-12-14',
    week: 'Gimnasio · desde el 18 dic', focus: 'Fuerza con pesas', secondary: 'Dos sesiones en orden',
    objective: 'A · Empuje y cuádriceps. B · Tirón, glúteos, isquios y abdomen. Si faltás, seguí por la sesión pendiente.',
    notes: 'Empezá con cinco minutos de entrada en calor. Elegí una carga que te deje 2–3 repeticiones en reserva. Registrá los kilos de cada serie.' } };
}

// Re-evaluate untouched suggestions against actual checks, not the names of
// yesterday's planned groups. Future previews also respect the preceding draft.
export function gymSuggestion(s: Session, data: AppData, today: string): Session | undefined {
  const slot = three.find(d => d.label === s.programTitle) ?? three.find(d => d.date === s.date);
  if (!slot || data.plan.routineRevision !== THREE_ID) return;
  const prior = data.sessions[addDays(s.date, -1)];
  const all = { ...CATALOG, ...data.custom };
  const blocked = new Set(prior ? activityGroups(prior, all) : []);
  if (prior && prior.date >= today && !blocked.size) for (const g of prior.groups) blocked.add(g);
  const weekStart = addDays(s.date, -((new Date(`${s.date}T12:00:00`).getDay() + 6) % 7));
  const previous = Object.values(data.sessions).filter(day => day.date >= weekStart && day.date < s.date);
  const week = new Set(previous.flatMap(completedIds).map(id => exerciseKey(all[id], id)));
  const trained = new Set(previous.flatMap(day => activityGroups(day, all)));
  // A different catalog ID can describe the same exercise. Weekly exclusions
  // apply to both aliases while leaving the original activity records intact.
  const allowed = (id: string) => !week.has(exerciseKey(all[id], id)) && !blocked.has(CATALOG[id].group);
  const ranked = [slot, ...three.filter(d => d !== slot)];
  const pending = (d: typeof slot) => d.ids.filter(id => allowed(id) && !trained.has(CATALOG[id].group)).length;
  const availableCount = (d: typeof slot) => d.ids.filter(allowed).length;
  const overdue = (d: typeof slot) => Number(d === slot && d.date < s.date && availableCount(d) > 0);
  // Cover muscles still pending this week before returning to a nominal slot.
  // If every group was trained, choose the fullest rested, unrepeated block.
  ranked.sort((a,b) => overdue(b) - overdue(a) || pending(b) - pending(a) || availableCount(b) - availableCount(a) ||
    Number(b === slot) - Number(a === slot));
  const ids: string[] = [];
  const groups = new Set<Session['groups'][number]>();
  for (const d of ranked) {
    for (const id of d.ids) {
      const group = CATALOG[id].group;
      if (ids.length === 8 || ids.includes(id) || !allowed(id) || (groups.size === 3 && !groups.has(group))) continue;
      ids.push(id);
      groups.add(group);
    }
  }
  // A mixed prior session can touch all three blocks. Fill only from
  // rested muscles, even if there are too few to offer eight exercises.
  if (ids.length < 8) {
    const available = ranked.flatMap(d => d.ids).filter(allowed);
    const bySize = [...new Set(available.map(id => CATALOG[id].group))].sort((a,b) =>
      available.filter(id => CATALOG[id].group === b).length - available.filter(id => CATALOG[id].group === a).length);
    ids.length = 0;
    groups.clear();
    for (const id of available) {
      const group = CATALOG[id].group;
      if (ids.length < 8 && bySize.slice(0,3).includes(group)) { ids.push(id); groups.add(group); }
    }
  }
  if (!ids.length) return { ...s, selectedExercises: [], mode: 'peso' };
  return { ...s, groups: [...groups], selectedExercises: ids, programTitle: slot.label, mode: 'peso', format: 'long' };
}

export function refreshGymDays(data: AppData, today: string, keepDate?: string): AppData {
  if (data.plan.routineRevision !== THREE_ID) return data;
  const sessions = { ...data.sessions };
  let changed = false;
  for (const date of Object.keys(sessions).sort()) {
    const s = sessions[date];
    if (date < today || date === keepDate || !activeGymDay(s, THREE_ID) || protectedDay(s)) continue;
    const next = gymSuggestion(s, { ...data, sessions }, today);
    if (!next || (s.mode === next.mode && s.groups.join() === next.groups.join() &&
        s.selectedExercises?.join() === next.selectedExercises?.join())) continue;
    sessions[date] = next;
    changed = true;
  }
  return changed ? { ...data, sessions } : data;
}

/** Explicit recovery for a manually edited proposal. A real check or set always wins. */
export function useGymSuggestion(s: Session, data: AppData, today: string): Session {
  if (s.date < today || s.saved || s.planner?.locked || completedIds(s).length ||
      Object.values(s.setLogs ?? {}).some(sets => sets.length)) return s;
  const suggested = gymSuggestion(s, data, today);
  if (!suggested?.selectedExercises?.length) return s;
  return { ...suggested, extras: [], replacements: {}, programmed: undefined, manuallyEdited: true };
}
