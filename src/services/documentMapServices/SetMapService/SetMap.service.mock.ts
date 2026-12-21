import { type WorkoutSet, WorkoutSetSchema } from '@aneuhold/core-ts-db-lib';
import MockUsers from '#util/MockUsers.ts';
import type { AddMockSetInfo } from './SetMap.service.mock.types.ts';
import setMapService from './SetMap.service.svelte.ts';

class SetMapServiceMock {
  reset(): void {
    setMapService.setMap({});
  }

  createSet(config: AddMockSetInfo): WorkoutSet {
    return WorkoutSetSchema.parse({
      userId: MockUsers.currentUserCto._id,
      workoutExerciseId: config.workoutExerciseId,
      workoutSessionId: config.workoutSessionId,
      workoutSessionExerciseId: config.workoutSessionExerciseId,
      plannedReps: config.plannedReps,
      plannedWeight: config.plannedWeight,
      plannedRir: config.plannedRir,
      actualReps: config.actualReps,
      actualWeight: config.actualWeight,
      rir: config.rir
    });
  }

  addSet(config: AddMockSetInfo): WorkoutSet {
    const doc = this.createSet(config);
    setMapService.addDocWithoutPersist(doc);
    return doc;
  }

  addManySets(docs: WorkoutSet[]): void {
    docs.forEach((doc) => setMapService.addDocWithoutPersist(doc));
  }
}

const setMapServiceMock = new SetMapServiceMock();
export default setMapServiceMock;
