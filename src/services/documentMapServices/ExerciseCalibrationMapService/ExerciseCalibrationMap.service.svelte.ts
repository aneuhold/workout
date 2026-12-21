import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';
import type { WorkoutExerciseCalibration } from '@aneuhold/core-ts-db-lib';
import DocumentMapStoreService from '#services/DocumentMapStoreService/DocumentMapStore.service.svelte.ts';
import { ctoGet } from '#util/ctoGet.ts';
import exerciseMapService from '../ExerciseMapService/ExerciseMap.service.svelte.ts';

class ExerciseCalibrationDocumentMapService extends DocumentMapStoreService<WorkoutExerciseCalibration> {
  constructor() {
    super('exerciseCalibrations', 'exerciseCalibrationMap');
  }

  override handleApiOutput(
    output: ProjectWorkoutPrimaryOutput,
    input: ProjectWorkoutPrimaryEndpointOptions
  ): void {
    this.applyApiGetOutput(
      output.exerciseCalibrations,
      input.get?.exerciseCalibrations,
      output.syncDate
    );
  }

  override addDoc(doc: WorkoutExerciseCalibration): void {
    super.addDoc(doc, ctoGet);
    exerciseMapService.updateCTOBestCalibration(doc);
  }
}

const exerciseCalibrationDocumentMapService = new ExerciseCalibrationDocumentMapService();
export default exerciseCalibrationDocumentMapService;
