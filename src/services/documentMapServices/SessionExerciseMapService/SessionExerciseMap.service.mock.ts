import {
  type WorkoutSessionExercise,
  WorkoutSessionExerciseSchema
} from '@aneuhold/core-ts-db-lib';
import MockUsers from '$util/MockUsers';
import type { AddMockSessionExerciseInfo } from './SessionExerciseMap.service.mock.types';
import sessionExerciseMapService from './SessionExerciseMap.service.svelte';

class SessionExerciseMapServiceMock {
  reset(): void {
    sessionExerciseMapService.setMap({});
  }

  addSessionExercise(config: AddMockSessionExerciseInfo): WorkoutSessionExercise {
    const doc = WorkoutSessionExerciseSchema.parse({
      userId: MockUsers.currentUserCto._id,
      workoutSessionId: config.workoutSessionId,
      workoutExerciseId: config.workoutExerciseId,
      setOrder: config.setOrder ?? [],
      rsm: config.rsm,
      fatigue: config.fatigue,
      sorenessScore: config.sorenessScore,
      performanceScore: config.performanceScore
    });
    sessionExerciseMapService.addDocWithoutPersist(doc);
    return doc;
  }

  addManySessionExercises(docs: WorkoutSessionExercise[]): void {
    docs.forEach((doc) => sessionExerciseMapService.addDocWithoutPersist(doc));
  }
}

const sessionExerciseMapServiceMock = new SessionExerciseMapServiceMock();
export default sessionExerciseMapServiceMock;
