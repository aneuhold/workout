import type { UUID } from 'crypto';

export type AddMockMicrocycleInfo = {
  workoutMesocycleId?: UUID;
  startDate: Date;
  endDate: Date;
  sessionOrder?: UUID[];
};
