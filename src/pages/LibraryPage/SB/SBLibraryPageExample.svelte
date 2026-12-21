<script lang="ts">
  import { type DocumentMap, type WorkoutExerciseCalibration } from '@aneuhold/core-ts-db-lib';
  import { untrack } from 'svelte';
  import exerciseCalibrationMapService from '#services/documentMapServices/ExerciseCalibrationMapService/ExerciseCalibrationMap.service.svelte.ts';
  import { MockDefaultExercise } from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.mock.types.ts';
  import exerciseMapService from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.svelte.ts';
  import MockDataService from '#services/MockDataService/MockData.service.ts';
  import LibraryPage from '../LibraryPage.svelte';

  let { populateDefaultData = true }: { populateDefaultData?: boolean } = $props();

  $effect(() => {
    // Track props to re-run the effect when they change
    const populate = populateDefaultData;

    untrack(() => {
      MockDataService.resetAll();

      if (populate) {
        MockDataService.setupBaseData();

        // Remove calibration and CTO for Dumbbell Lateral Raise so the library
        // shows at least one uncalibrated exercise with the warning state
        const lateralRaise = exerciseMapService.allDocs.find(
          (e) => e.exerciseName === MockDefaultExercise.DumbbellLateralRaise.toString()
        );
        if (lateralRaise) {
          const filteredCalMap: DocumentMap<WorkoutExerciseCalibration> = {};
          for (const cal of exerciseCalibrationMapService.allDocs) {
            if (cal.workoutExerciseId !== lateralRaise._id) {
              filteredCalMap[cal._id] = cal;
            }
          }
          exerciseCalibrationMapService.setMap(filteredCalMap);
          exerciseMapService.setExerciseCTOs(
            exerciseMapService.exerciseCTOs.filter((cto) => cto._id !== lateralRaise._id)
          );
        }
      }
    });

    return () => {
      untrack(() => {
        MockDataService.resetAll();
      });
    };
  });
</script>

<LibraryPage />
