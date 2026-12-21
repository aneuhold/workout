import equipmentTypeMapService from '#services/documentMapServices/EquipmentTypeMapService/EquipmentTypeMap.service.svelte.ts';
import exerciseCalibrationMapService from '#services/documentMapServices/ExerciseCalibrationMapService/ExerciseCalibrationMap.service.svelte.ts';
import exerciseMapService from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.svelte.ts';
import mesocycleMapService from '#services/documentMapServices/MesocycleMapService/MesocycleMap.service.svelte.ts';
import microcycleMapService from '#services/documentMapServices/MicrocycleMapService/MicrocycleMap.service.svelte.ts';
import muscleGroupMapService from '#services/documentMapServices/MuscleGroupMapService/MuscleGroupMap.service.svelte.ts';
import sessionExerciseMapService from '#services/documentMapServices/SessionExerciseMapService/SessionExerciseMap.service.svelte.ts';
import sessionMapService from '#services/documentMapServices/SessionMapService/SessionMap.service.svelte.ts';
import setMapService from '#services/documentMapServices/SetMapService/SetMap.service.svelte.ts';
import type AbstractDocumentMapStoreService from '#services/DocumentMapStoreService/AbstractDocumentMapStore.service.ts';
import userConfigService from '#services/UserConfigService/UserConfig.service.svelte.ts';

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
