import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';
import type { WorkoutEquipmentType, WorkoutExercise } from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';
import { SvelteSet } from 'svelte/reactivity';
import DocumentMapStoreService from '#services/DocumentMapStoreService/DocumentMapStore.service.svelte.ts';

class EquipmentTypeDocumentMapService extends DocumentMapStoreService<WorkoutEquipmentType> {
  constructor() {
    super('equipmentTypes', 'equipmentTypeMap');
  }

  override handleApiOutput(
    output: ProjectWorkoutPrimaryOutput,
    input: ProjectWorkoutPrimaryEndpointOptions
  ): void {
    this.applyApiGetOutput(output.equipmentTypes, input.get?.equipmentTypes, output.syncDate);
  }

  /**
   * Returns the unique equipment types referenced by the given exercises.
   * O(e) where e = exercises.length, each lookup is O(1).
   *
   * @param exercises The exercises to look up equipment types for
   */
  getEquipmentTypesForExercises(exercises: WorkoutExercise[]): WorkoutEquipmentType[] {
    const seen = new SvelteSet<UUID>();
    const equipmentTypes: WorkoutEquipmentType[] = [];
    for (const exercise of exercises) {
      if (!seen.has(exercise.workoutEquipmentTypeId)) {
        seen.add(exercise.workoutEquipmentTypeId);
        const et = this.getDoc(exercise.workoutEquipmentTypeId);
        if (et) equipmentTypes.push(et);
      }
    }
    return equipmentTypes;
  }
}

const equipmentTypeDocumentMapService = new EquipmentTypeDocumentMapService();
export default equipmentTypeDocumentMapService;
