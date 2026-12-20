import type { UUID } from 'crypto';

export type AddMockSessionInfo = {
  workoutMicrocycleId?: UUID;
  title: string;
  startTime: Date;
  complete?: boolean;
  sessionExerciseOrder?: UUID[];
};

export type AddMockFreeFormSessionInfo = {
  title?: string;
  startTime?: Date;
  complete?: boolean;
  exerciseCount: number;
  setsPerExercise?: number;
  loggedSetCount?: number;
  /** When set, each set gets this planned rep count (no actual values needed). */
  plannedRepsPerSet?: number;
  /** When set, each set gets this planned weight (no actual values needed). */
  plannedWeightPerSet?: number;
};
