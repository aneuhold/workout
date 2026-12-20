import type {
  CycleType,
  WorkoutMesocycle,
  WorkoutMicrocycle,
  WorkoutSession,
  WorkoutSessionExercise,
  WorkoutSet
} from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';

export type AddMockMesocycleInfo = {
  cycleType?: CycleType;
  plannedSessionCountPerMicrocycle?: number;
  plannedMicrocycleLengthInDays?: number;
  plannedMicrocycleRestDays?: number[];
  plannedMicrocycleCount?: number;
  calibratedExercises?: UUID[];
  title?: string;
};

export type MockGenerateFullMesocycleConfig = {
  title?: string;
  cycleType?: CycleType;
  microcycleCount?: number;
  microcycleLengthInDays?: number;
  restDays?: number[];
  sessionsPerMicrocycle?: number;
  /**
   * Determines what the first microcycle will start at. Does not actually set the real startDate
   * on the Mesocycle, because that indicates the user has started the cycle.
   */
  startDate: Date;
  completedSessionCount?: number;
  completedDate?: Date | null;
};

export type MockGeneratedMesocycleData = {
  mesocycle: WorkoutMesocycle;
  microcycles: WorkoutMicrocycle[];
  sessions: WorkoutSession[];
  sessionExercises: WorkoutSessionExercise[];
  sets: WorkoutSet[];
};
