import { beforeEach, describe, expect, it } from 'vitest';
import LocalData from '#util/LocalData/LocalData.ts';
import SessionStorageBackend from '#util/LocalData/SessionStorageBackend.ts';
import muscleGroupMapServiceMock from './MuscleGroupMap.service.mock.ts';
import { MockDefaultMuscleGroup } from './MuscleGroupMap.service.mock.types.ts';
import muscleGroupMapService from './MuscleGroupMap.service.svelte.ts';

describe('Unit Tests', () => {
  describe('hydrate', () => {
    beforeEach(async () => {
      await LocalData.init(new SessionStorageBackend());
    });

    it('should restore the volume CTOs that were set before', async () => {
      muscleGroupMapServiceMock.setVolumeHistory({
        [MockDefaultMuscleGroup.Chest]: { startingSetCount: 8, exerciseCount: 2 }
      });
      const ctoIds = muscleGroupMapService.allVolumeCTOs.map((cto) => cto._id);
      const cachedCTOMap = await LocalData.getDocumentMap(
        LocalData.storedKeyNames.muscleGroupVolumeCTOMap
      );
      muscleGroupMapService.setVolumeCTOs([]);
      await LocalData.setDocumentMap(
        LocalData.storedKeyNames.muscleGroupVolumeCTOMap,
        cachedCTOMap ?? { map: {} }
      );

      await muscleGroupMapService.hydrate();

      expect(ctoIds.length).toBeGreaterThan(0);
      expect(muscleGroupMapService.allVolumeCTOs.map((cto) => cto._id)).toEqual(ctoIds);
    });

    it('should report the cache complete only when the muscle group map and volume CTO map are cached', async () => {
      await LocalData.clearWorkoutDocuments();
      await LocalData.setDocumentMap(LocalData.storedKeyNames.muscleGroupMap, { map: {} });

      expect(await muscleGroupMapService.hydrate()).toBe(false);

      await LocalData.setDocumentMap(LocalData.storedKeyNames.muscleGroupVolumeCTOMap, {
        map: {}
      });

      expect(await muscleGroupMapService.hydrate()).toBe(true);
    });
  });
});
