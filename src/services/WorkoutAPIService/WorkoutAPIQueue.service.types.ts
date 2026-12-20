import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';

/**
 * Applies the output of a get request to app state.
 *
 * @param output The output of the get request
 * @param input The get request that was sent
 */
export type WorkoutAPIGetOutputHandler = (
  output: ProjectWorkoutPrimaryOutput,
  input: ProjectWorkoutPrimaryEndpointOptions
) => void;
