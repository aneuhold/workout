import equipmentTypeMapServiceMock from '#services/documentMapServices/EquipmentTypeMapService/EquipmentTypeMap.service.mock.ts';
import exerciseCalibrationMapServiceMock from '#services/documentMapServices/ExerciseCalibrationMapService/ExerciseCalibrationMap.service.mock.ts';
import exerciseMapServiceMock from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.mock.ts';
import mesocycleMapServiceMock from '#services/documentMapServices/MesocycleMapService/MesocycleMap.service.mock.ts';
import microcycleMapServiceMock from '#services/documentMapServices/MicrocycleMapService/MicrocycleMap.service.mock.ts';
import muscleGroupMapServiceMock from '#services/documentMapServices/MuscleGroupMapService/MuscleGroupMap.service.mock.ts';
import sessionExerciseMapServiceMock from '#services/documentMapServices/SessionExerciseMapService/SessionExerciseMap.service.mock.ts';
import sessionMapServiceMock from '#services/documentMapServices/SessionMapService/SessionMap.service.mock.ts';
import setMapServiceMock from '#services/documentMapServices/SetMapService/SetMap.service.mock.ts';
import userConfigServiceMock from '#services/UserConfigService/UserConfig.service.mock.ts';
import type { MockBaseData } from './types.ts';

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
