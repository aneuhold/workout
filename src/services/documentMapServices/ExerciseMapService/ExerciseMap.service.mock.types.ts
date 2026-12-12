import type {
  ExerciseProgressionType,
  ExerciseRepRange,
  Fatigue,
  WorkoutExerciseCTO
} from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';

export enum MockDefaultExercise {
  BarbellBenchPress = 'Barbell Bench Press',
  PullUps = 'Pull-ups',
  BarbellSquat = 'Barbell Squat',
  DumbbellLateralRaise = 'Dumbbell Lateral Raise',
  CableTricepPushdown = 'Cable Tricep Pushdown',
  RomanianDeadlift = 'Romanian Deadlift',
  InclineDumbbellPress = 'Incline Dumbbell Press',
  BarbellRow = 'Barbell Row',
  BulgarianSplitSquat = 'Bulgarian Split Squat',
  BarbellCurl = 'Barbell Curl',
  CableFacePull = 'Cable Face Pull',
  HipThrust = 'Hip Thrust'
}

export type AddMockExerciseInfo = {
  exerciseName: string;
  workoutEquipmentTypeId: UUID;
  repRange: ExerciseRepRange;
  preferredProgressionType?: ExerciseProgressionType;
  primaryMuscleGroups?: UUID[];
  secondaryMuscleGroups?: UUID[];
  restSeconds?: number;
  notes?: string;
  initialFatigueGuess?: Fatigue;
};

export type MockDerivedExerciseCTOFields = Pick<
  WorkoutExerciseCTO,
  | 'bestSet'
  | 'lastSessionExercise'
  | 'lastSessionSets'
  | 'lastAccumulationSessionExercise'
  | 'lastAccumulationSessionSets'
>;
