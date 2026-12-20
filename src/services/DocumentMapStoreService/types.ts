import type { ProjectWorkoutPrimaryEndpointOptions } from '@aneuhold/core-ts-api-lib';
import type { BaseDocument } from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';
import type { Updater } from 'svelte/store';

export type DocumentInsertOrUpdateInfo<T extends BaseDocument> = {
  insert?: T[];
  update?: T[];
  delete?: UUID[];
  get?: ProjectWorkoutPrimaryEndpointOptions['get'];
};

export type UpsertManyInfo<T> = {
  filter: (currentChild: T) => boolean;
  mutator: Updater<T>;
  newDocs: T[];
};

/**
 * Names of the workout collections that the primary API can insert / update /
 * delete (CTOs and other derived outputs are excluded). Equivalently, the keys
 * of the `insert` payload on `ProjectWorkoutPrimaryEndpointOptions`.
 */
export type WorkoutApiInsertKey = keyof NonNullable<ProjectWorkoutPrimaryEndpointOptions['insert']>;
