import equipmentTypeMapService from '#services/documentMapServices/EquipmentTypeMapService/EquipmentTypeMap.service.svelte.ts';
import exerciseCalibrationMapService from '#services/documentMapServices/ExerciseCalibrationMapService/ExerciseCalibrationMap.service.svelte.ts';
import exerciseMapServiceMock from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.mock.ts';
import exerciseMapService from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.svelte.ts';
import mockBackendService from '#services/MockBackendService/MockBackend.service.ts';
import MockScenarioService from '#services/MockScenarioService/MockScenario.service.ts';
import { FullAppScenario } from '#services/MockScenarioService/types.ts';
import WorkoutHydrationService from '#services/WorkoutHydration.service.ts';
import { currentUser } from '#stores/local/currentUser/currentUser.ts';
import MockUsers from '#util/MockUsers.ts';

/**
 * The heavy half of demo mode, kept apart so the mock scenario code only loads
 * once a visitor enters the demo.
 */
class DemoSetupService {
  /**
   * Restores this tab's demo after a page load.
   */
  async resume(): Promise<void> {
    mockBackendService.install();
    await Promise.all([currentUser.hydrate(), WorkoutHydrationService.hydrateDocumentMaps()]);
    this.#rebuildExerciseCTOs();
  }

  /**
   * Starts a fresh demo, replacing any stored one.
   */
  seed(): void {
    mockBackendService.install();
    // Setup the demo user first so they are considered logged in before
    // the scenario is setup.
    currentUser.set({
      userId: MockUsers.currentUserCto._id,
      username: 'Demo User',
      password: '',
      accessToken: 'demo-mode-token',
      refreshTokenString: null
    });
    MockScenarioService.setupScenario(FullAppScenario.MidTrainingWithHistory);
    this.#rebuildExerciseCTOs();
    // The scenario adds its documents without persisting them
    WorkoutHydrationService.persistDocumentMapsToLocalData();
  }

  /**
   * Rebuilds the exercise CTOs from the documents the map services hold. CTOs
   * summarize the sessions, calibrations, and equipment, so those documents
   * have to exist before they are built.
   */
  #rebuildExerciseCTOs(): void {
    exerciseMapServiceMock.setDefaultExerciseCTOs(
      exerciseCalibrationMapService.allDocs,
      exerciseMapService.allDocs,
      equipmentTypeMapService.allDocs
    );
  }
}

const demoSetupService = new DemoSetupService();
export default demoSetupService;
