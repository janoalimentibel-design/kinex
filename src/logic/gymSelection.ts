import { UNCONFIRMED_EQUIPMENT } from '../data/gym';
import type { GroupId, Session } from '../db/schema';
import { completedIds } from './activity';
import { addDays } from './homeRoutine';

// Explicit equipment list: the catalog's "peso" mode also includes elastic bands.
export const gymPool: Record<string, string[]> = {
  pecho: ['bench_press', 'incline_bench_press', 'pec_deck', 'dumbbell_fly', 'dumbbell_floor_press', 'cable_crossover', 'decline_db_press', 'decline_barbell_press'],
  espalda: ['lat_pulldown_chest', 'chest_supported_db_row', 'cable_low_row', 'cable_pullover', 'neutral_lat_pulldown', 'dumbbell_row', 'seated_row_machine', 'lat_pulldown_supine', 'bent_over_dumbbell_row', 'barbell_row', 'supported_kettlebell_row'],
  hombro: ['dumbbell_shoulder_press', 'lateral_raise_db', 'cable_face_pull', 'incline_reverse_fly', 'front_raise_db', 'barbell_military_press'],
  bicep: ['incline_db_curl', 'hammer_curl_db', 'cable_curl', 'concentration_curl', 'barbell_curl', 'preacher_curl', 'dumbbell_curl'],
  tricep: ['straight_bar_pressdown', 'overhead_triceps_db', 'supported_db_kickback', 'rope_pressdown', 'french_press', 'cable_overhead_triceps'],
  pierna: ['goblet_squat', 'hip_thrust', 'bench_leg_extension', 'standing_calf_raise', 'reverse_lunge_db', 'seated_calf_raise_db', 'seated_leg_curl', 'leg_press_incline', 'lying_leg_curl', 'hip_abduction_machine', 'dumbbell_lunge', 'calf_machine', 'hack_squat', 'cable_glute_kickback', 'kettlebell_sit_to_stand', 'front_squat', 'back_squat', 'romanian_deadlift'],
  core: ['cable_pallof', 'bumper_dead_bug', 'suitcase', 'kneeling_cable_crunch'],
};

export function gymChoices(group: GroupId, date: string, sessions: Record<string, Session>): string[] {
  const last = new Map<string, string>();
  for (const day of Object.values(sessions)) {
    if (day.date >= date) continue;
    for (const recorded of completedIds(day)) {
      const id = recorded === 'leg_ext' ? 'bench_leg_extension' : recorded;
      if ((last.get(id) ?? '') < day.date) last.set(id, day.date);
    }
  }
  const yesterday = addDays(date, -1);
  return (gymPool[group] ?? []).filter(id => last.get(id) !== yesterday)
    .sort((a, b) => Number(UNCONFIRMED_EQUIPMENT.has(a)) - Number(UNCONFIRMED_EQUIPMENT.has(b)) || (last.get(a) ?? '').localeCompare(last.get(b) ?? ''));
}
