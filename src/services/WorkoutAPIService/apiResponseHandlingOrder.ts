import equipmentTypeMapService from '$services/documentMapServices/EquipmentTypeMapService/EquipmentTypeMap.service.svelte';
import exerciseCalibrationMapService from '$services/documentMapServices/ExerciseCalibrationMapService/ExerciseCalibrationMap.service.svelte';
import exerciseMapService from '$services/documentMapServices/ExerciseMapService/ExerciseMap.service.svelte';
import mesocycleMapService from '$services/documentMapServices/MesocycleMapService/MesocycleMap.service.svelte';
import microcycleMapService from '$services/documentMapServices/MicrocycleMapService/MicrocycleMap.service.svelte';
import muscleGroupMapService from '$services/documentMapServices/MuscleGroupMapService/MuscleGroupMap.service.svelte';
import sessionExerciseMapService from '$services/documentMapServices/SessionExerciseMapService/SessionExerciseMap.service.svelte';
import sessionMapService from '$services/documentMapServices/SessionMapService/SessionMap.service.svelte';
import setMapService from '$services/documentMapServices/SetMapService/SetMap.service.svelte';
import type AbstractDocumentMapStoreService from '$services/DocumentMapStoreService/AbstractDocumentMapStore.service';
import userConfigService from '$services/UserConfigService/UserConfig.service.svelte';

/**
 * The document map services that handle API output, in the order in which API
 * output is applied.
 *
 * `WorkoutAPI.service.ts` must never import this file: the document map
 * services import `WorkoutAPIService`, so that import forms a cycle.
 */
const apiResponseHandlingOrder: AbstractDocumentMapStoreService[] = [
  mesocycleMapService,
  microcycleMapService,
  sessionMapService,
  sessionExerciseMapService,
  setMapService,
  exerciseMapService,
  exerciseCalibrationMapService,
  muscleGroupMapService,
  equipmentTypeMapService,
  userConfigService
];

export default apiResponseHandlingOrder;
