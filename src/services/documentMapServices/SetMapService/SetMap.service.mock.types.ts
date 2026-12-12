import type { UUID } from 'crypto';

export type AddMockSetInfo = {
  workoutExerciseId: UUID;
  workoutSessionId: UUID;
  workoutSessionExerciseId: UUID;
  plannedReps?: number;
  plannedWeight?: number;
  plannedRir?: number | null;
  actualReps?: number;
  actualWeight?: number;
  rir?: number;
};
