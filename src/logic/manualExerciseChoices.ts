import { RETIRED_EXERCISES } from '../data/gym';
import type { GroupId } from '../db/schema';
import { candidates, type ExerciseMap } from './session';

/** Manual choices use the whole library, independently of automatic suggestions. */
export function manualExerciseChoices(all: ExerciseMap, group: GroupId, selected: readonly string[] = []) {
  const current = new Set(selected);
  return candidates(all, group, 'mix', true)
    .filter(exercise => !RETIRED_EXERCISES.has(exercise.id) && !current.has(exercise.id));
}
