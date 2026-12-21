import { type WorkoutMicrocycle, WorkoutMicrocycleSchema } from '@aneuhold/core-ts-db-lib';
import MockUsers from '#util/MockUsers.ts';
import type { AddMockMicrocycleInfo } from './MicrocycleMap.service.mock.types.ts';
import microcycleMapService from './MicrocycleMap.service.svelte.ts';

class MicrocycleMapServiceMock {
  reset(): void {
    microcycleMapService.setMap({});
  }

  addMicrocycle(config: AddMockMicrocycleInfo): WorkoutMicrocycle {
    const doc = WorkoutMicrocycleSchema.parse({
      userId: MockUsers.currentUserCto._id,
      workoutMesocycleId: config.workoutMesocycleId,
      startDate: config.startDate,
      endDate: config.endDate,
      sessionOrder: config.sessionOrder ?? []
    });
    microcycleMapService.addDocWithoutPersist(doc);
    return doc;
  }

  addManyMicrocycles(docs: WorkoutMicrocycle[]): void {
    docs.forEach((doc) => microcycleMapService.addDocWithoutPersist(doc));
  }
}

const microcycleMapServiceMock = new MicrocycleMapServiceMock();
export default microcycleMapServiceMock;
