import equipmentTypeMapServiceMock from '$services/documentMapServices/EquipmentTypeMapService/EquipmentTypeMap.service.mock';
import exerciseCalibrationMapServiceMock from '$services/documentMapServices/ExerciseCalibrationMapService/ExerciseCalibrationMap.service.mock';
import exerciseMapServiceMock from '$services/documentMapServices/ExerciseMapService/ExerciseMap.service.mock';
import mesocycleMapServiceMock from '$services/documentMapServices/MesocycleMapService/MesocycleMap.service.mock';
import microcycleMapServiceMock from '$services/documentMapServices/MicrocycleMapService/MicrocycleMap.service.mock';
import muscleGroupMapServiceMock from '$services/documentMapServices/MuscleGroupMapService/MuscleGroupMap.service.mock';
import sessionExerciseMapServiceMock from '$services/documentMapServices/SessionExerciseMapService/SessionExerciseMap.service.mock';
import sessionMapServiceMock from '$services/documentMapServices/SessionMapService/SessionMap.service.mock';
import setMapServiceMock from '$services/documentMapServices/SetMapService/SetMap.service.mock';
import userConfigServiceMock from '$services/UserConfigService/UserConfig.service.mock';
import type { MockBaseData } from './types';

/**
 * Resets the mock document map services together, and builds the base data
 * every scenario starts from.
 */
export default class MockDataService {
  /**
   * Resets all document map service mocks to empty state.
   */
  static resetAll(): void {
    muscleGroupMapServiceMock.reset();
    equipmentTypeMapServiceMock.reset();
    exerciseMapServiceMock.reset();
    exerciseCalibrationMapServiceMock.reset();
    mesocycleMapServiceMock.reset();
    microcycleMapServiceMock.reset();
    sessionMapServiceMock.reset();
    sessionExerciseMapServiceMock.reset();
    setMapServiceMock.reset();
    userConfigServiceMock.reset();
  }

  /**
   * Populates the default muscle groups, equipment types, exercises, and
   * calibrations into the mock services.
   */
  static setupBaseData(): MockBaseData {
    muscleGroupMapServiceMock.addDefaultMuscleGroups();
    const equipmentTypes = equipmentTypeMapServiceMock.addDefaultEquipmentTypes();
    const exercises = exerciseMapServiceMock.addDefaultExercises();
    const calibrations = exerciseCalibrationMapServiceMock.addDefaultCalibrations();
    const exerciseCTOs = exerciseMapServiceMock.setDefaultExerciseCTOs(
      calibrations,
      exercises,
      equipmentTypes
    );

    return { exercises, calibrations, equipmentTypes, exerciseCTOs };
  }
}
