import type {
  WorkoutExerciseCTO,
  WorkoutMicrocycle,
  WorkoutMuscleGroupVolumeCTO,
  WorkoutSession,
  WorkoutSessionExercise,
  WorkoutSet
} from '@aneuhold/core-ts-db-lib';

export type MesocycleChildDocs = {
  microcycles: WorkoutMicrocycle[];
  sessions: WorkoutSession[];
  sessionExercises: WorkoutSessionExercise[];
  sets: WorkoutSet[];
};

export type MesocycleAssociatedDocs = MesocycleChildDocs & {
  exerciseCTOs: WorkoutExerciseCTO[];
  volumeCTOs: WorkoutMuscleGroupVolumeCTO[];
};
