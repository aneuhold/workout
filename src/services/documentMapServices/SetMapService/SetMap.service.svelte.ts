import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';
import type { WorkoutSet } from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';
import type { Updater } from 'svelte/store';
import DocumentMapStoreService from '#services/DocumentMapStoreService/DocumentMapStore.service.svelte.ts';
import { ctoGet } from '#util/ctoGet.ts';
import exerciseMapService from '../ExerciseMapService/ExerciseMap.service.svelte.ts';

class SetDocumentMapService extends DocumentMapStoreService<WorkoutSet> {
  constructor() {
    super('sets', 'setMap');
  }

  override handleApiOutput(
    output: ProjectWorkoutPrimaryOutput,
    input: ProjectWorkoutPrimaryEndpointOptions
  ): void {
    this.applyApiGetOutput(output.sets, input.get?.sets, output.syncDate);
  }

  override updateDoc(docId: UUID, mutator: Updater<WorkoutSet>): void {
    super.updateDoc(docId, mutator, ctoGet);
    const updated = this.getDoc(docId);
    if (updated?.actualWeight != null && updated.actualReps) {
      exerciseMapService.updateCTOBestSet(updated);
    }
  }
}

const setDocumentMapService = new SetDocumentMapService();
export default setDocumentMapService;
