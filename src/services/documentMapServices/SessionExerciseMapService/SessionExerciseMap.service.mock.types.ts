import type { Fatigue, RSM } from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';

export type AddMockSessionExerciseInfo = {
  workoutSessionId: UUID;
  workoutExerciseId: UUID;
  setOrder?: UUID[];
  rsm?: RSM;
  fatigue?: Fatigue;
  sorenessScore?: number;
  performanceScore?: number;
};
