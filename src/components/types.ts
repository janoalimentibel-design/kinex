import type { ParsedBackup } from '../db/backup';
import type { AppData } from '../db/bootstrap';
import type { CustomExercise, GroupId, Plan, Session, V2Data, TrainingProfile } from '../db/schema';
import type { ExerciseEdit } from '../logic/exerciseEdits';
import type { ExerciseMap } from '../logic/session';

export type View = 'today' | 'lib' | 'hist' | 'plan' | 'requests';

export type ModalState =
  | { type: 'combo' }
  | { type: 'revisions' }
  | { type: 'addToGroup'; group: GroupId }
  | { type: 'replace'; origId: string; group: GroupId }
  | { type: 'saveSession' }
  | { type: 'libInfo'; id: string }
  | { type: 'addCustom' }
  | { type: 'summary'; text: string }
  | { type: 'importPreview'; parsed: ParsedBackup }
  | null;

// Contexto que App pasa a vistas y sheets: datos + mutaciones con persistencia write-through.
export interface Ctx {
  sync: ReturnType<typeof import('../sync/usePrivateSync').usePrivateSync>;
  data: AppData;
  allEx: ExerciseMap;
  curDate: string;
  session: Session;
  setCurDate(date: string): void;
  setView(view: View): void;
  setModal(modal: ModalState): void;
  useGymSuggestion(): void;
  patchSession(patch: Partial<Session> | ((session: Session) => Partial<Session>)): void;
  editExercise(edit: ExerciseEdit): void;
  saveActivityData(date: string, patch: import('../logic/aerobic').ActivityData, expectedSignature: string): Promise<void>;
  restoreSession(session: Session, customExercises?: CustomExercise[]): Promise<void>;
  putSessions(sessions: Session[]): void;
  loadReviewedRoutine(preferToday?: boolean): Promise<void>;
  putProfile(profile: TrainingProfile): Promise<void>;
  putPlan(plan: Partial<Plan>): void;
  putCustom(exercise: CustomExercise): void;
  importAll(data: V2Data, source: 'v0' | 'v1' | 'v2'): Promise<void>;
  startRest(label: string, seconds: number): void;
  startTimer(label: string, seconds: number): void;
}
