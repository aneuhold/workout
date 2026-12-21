import type { ProjectWorkoutPrimaryEndpointOptions, Translations } from '@aneuhold/core-ts-api-lib';
import type { BaseDocument, DocumentMap, WorkoutUserConfig } from '@aneuhold/core-ts-db-lib';
import { DateService } from '@aneuhold/core-ts-lib';
import { Capacitor } from '@capacitor/core';
import type { CurrentUser } from '#stores/local/currentUser/types.ts';
import type { ILocalDataBackend } from './ILocalDataBackend.ts';
import IndexedDbBackend from './IndexedDbBackend.ts';
import LocalStorageBackend from './LocalStorageBackend.ts';
import PreferencesBackend from './PreferencesBackend.ts';
import SqliteBackend from './SqliteBackend.ts';
import { STORAGE_PREFIX } from './storagePrefix.ts';

/**
 * Single public entry point for client-side persistence. Routes each key to
 * a small-tier or large-tier backend depending on payload size.
 */
export default class LocalData {
  /**
   * A prefix before all stored key names in case cache busting needs to happen
   * at some point. Sourced from `storagePrefix.ts` so build-time scripts can
   * read the same value without booting SvelteKit.
   */
  static #PREFIX = STORAGE_PREFIX;

  static storedKeyNames = {
    currentUser: `${this.#PREFIX}currentUser`,
    translations: `${this.#PREFIX}translations`,
    apiRequestQueue: `${this.#PREFIX}apiRequestQueue`,
    workoutUserConfig: `${this.#PREFIX}workoutUserConfig`,
    // Workout document maps
    mesocycleMap: `${this.#PREFIX}mesocycleMap`,
    microcycleMap: `${this.#PREFIX}microcycleMap`,
    sessionMap: `${this.#PREFIX}sessionMap`,
    sessionExerciseMap: `${this.#PREFIX}sessionExerciseMap`,
    setMap: `${this.#PREFIX}setMap`,
    exerciseMap: `${this.#PREFIX}exerciseMap`,
    exerciseCalibrationMap: `${this.#PREFIX}exerciseCalibrationMap`,
    muscleGroupMap: `${this.#PREFIX}muscleGroupMap`,
    equipmentTypeMap: `${this.#PREFIX}equipmentTypeMap`,
    exerciseCTOMap: `${this.#PREFIX}exerciseCTOMap`,
    muscleGroupVolumeCTOMap: `${this.#PREFIX}muscleGroupVolumeCTOMap`
  };

  /**
   * Keys whose payloads are small enough (~<100 KB) to fit comfortably in
   * `localStorage` on web and `UserDefaults`/`SharedPreferences` on native.
   * Everything else routes to the large-tier backend.
   */
  static #smallTierKeys: ReadonlySet<string> = new Set([this.storedKeyNames.currentUser]);

  static #smallBackend: ILocalDataBackend = Capacitor.isNativePlatform()
    ? new PreferencesBackend()
    : new LocalStorageBackend();
  static #largeBackend: ILocalDataBackend = Capacitor.isNativePlatform()
    ? new SqliteBackend()
    : new IndexedDbBackend();
  static #initialized = false;

  /**
   * Opens any backend resources (SQLite connection, IndexedDB upgrade) and
   * fires off the legacy-prefix cleanup. Safe to call multiple times; only
   * the first call has effect.
   *
   * @param backend Replaces the platform's small-tier and large-tier backends
   *   with this one backend
   */
  static async init(backend?: ILocalDataBackend): Promise<void> {
    if (this.#initialized) return;
    this.#initialized = true;
    if (backend) {
      this.#smallBackend = backend;
      this.#largeBackend = backend;
    }
    if (this.#smallBackend === this.#largeBackend) {
      await this.#smallBackend.init?.();
    } else {
      await Promise.all([this.#smallBackend.init?.(), this.#largeBackend.init?.()]);
    }
    void this.#cleanupOldVersions();
  }

  static async getTranslations(): Promise<Translations | null> {
    return this.#getStoredObject<Translations>(this.storedKeyNames.translations);
  }

  static async setTranslations(newTranslations: Translations | null): Promise<void> {
    await this.#storeValue(this.storedKeyNames.translations, JSON.stringify(newTranslations));
  }

  static async getCurrentUser(): Promise<CurrentUser | null> {
    return this.#getStoredObject<CurrentUser>(this.storedKeyNames.currentUser);
  }

  static async setCurrentUser(newUser: CurrentUser | null): Promise<void> {
    await this.#storeValue(this.storedKeyNames.currentUser, JSON.stringify(newUser));
  }

  static async getApiRequestQueue(): Promise<ProjectWorkoutPrimaryEndpointOptions[]> {
    return (
      (await this.#getStoredObject<ProjectWorkoutPrimaryEndpointOptions[]>(
        this.storedKeyNames.apiRequestQueue
      )) ?? []
    );
  }

  static async setApiRequestQueue(
    newRequestQueue: ProjectWorkoutPrimaryEndpointOptions[]
  ): Promise<void> {
    await this.#storeValue(this.storedKeyNames.apiRequestQueue, JSON.stringify(newRequestQueue));
  }

  static async getWorkoutUserConfig(): Promise<WorkoutUserConfig | null> {
    return this.#getStoredObject<WorkoutUserConfig>(this.storedKeyNames.workoutUserConfig);
  }

  static async setWorkoutUserConfig(newConfig: WorkoutUserConfig | null): Promise<void> {
    await this.#storeValue(this.storedKeyNames.workoutUserConfig, JSON.stringify(newConfig));
  }

  /**
   * Persists a document map and its `lastSyncDate` under the given key in one
   * write, so the two always match.
   *
   * @param key The storage key to persist under (from `storedKeyNames`)
   * @param storedMap The data for the map
   * @param storedMap.map The document map
   * @param storedMap.lastSyncDate The `syncDate` of the last API response whose
   *   documents were applied to the map. Absent for maps that are always
   *   fetched in full.
   */
  static async setDocumentMap<T extends BaseDocument>(
    key: string,
    storedMap: { map: DocumentMap<T>; lastSyncDate?: Date }
  ): Promise<void> {
    await this.#storeValue(key, JSON.stringify(storedMap));
  }

  /**
   * Reads a previously persisted document map and its `lastSyncDate` for the
   * given key, or `null` if no cached value is found.
   *
   * @param key The storage key to read from (from `storedKeyNames`)
   */
  static async getDocumentMap<T extends BaseDocument>(
    key: string
  ): Promise<{ map: DocumentMap<T>; lastSyncDate?: Date } | null> {
    return this.#getStoredObject<{ map: DocumentMap<T>; lastSyncDate?: Date }>(key);
  }

  /**
   * Wipes every cached workout document map and the workout user config.
   * Intended for logout so a different user signing in on the same browser
   * doesn't see (or hydrate) the previous session's data. Targets every key
   * whose stored name ends in `Map` (the naming convention shared by all
   * workout-map entries in {@link storedKeyNames}), plus `workoutUserConfig`.
   */
  static async clearWorkoutDocuments(): Promise<void> {
    const removals: Promise<void>[] = [];
    for (const key of Object.values(this.storedKeyNames)) {
      if (key.endsWith('Map') || key === this.storedKeyNames.workoutUserConfig) {
        removals.push(this.#getBackendFor(key).remove(key));
      }
    }
    await Promise.all(removals);
  }

  static #getBackendFor(key: string): ILocalDataBackend {
    return this.#smallTierKeys.has(key) ? this.#smallBackend : this.#largeBackend;
  }

  static async #storeValue(key: string, value: string): Promise<void> {
    await this.#getBackendFor(key).set(key, value);
  }

  static async #getValue(key: string): Promise<string | null> {
    return this.#getBackendFor(key).get(key);
  }

  /**
   * Removes entries from previous prefix versions across every backend so
   * they don't pile up when the prefix is bumped. Each backend owns the
   * predicate it uses to scope deletion safely within its namespace.
   */
  static async #cleanupOldVersions(): Promise<void> {
    const backends =
      this.#smallBackend === this.#largeBackend
        ? [this.#smallBackend]
        : [this.#smallBackend, this.#largeBackend];
    await Promise.all(backends.map((backend) => backend.cleanupOldVersions(this.#PREFIX)));
  }

  /**
   * Gets a stored object with some basic validation. Parses with the date
   * reviver so timestamp fields land back as `Date` instances.
   *
   * @param key The key to get the object for.
   */
  static async #getStoredObject<ObjectType>(key: string): Promise<ObjectType | null> {
    const currentlyStoredValue = await this.#getValue(key);
    if (
      currentlyStoredValue &&
      currentlyStoredValue !== '' &&
      currentlyStoredValue !== 'undefined' &&
      typeof currentlyStoredValue === 'string'
    ) {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      const parsed = JSON.parse(currentlyStoredValue, DateService.dateReviver) as ObjectType;
      if (typeof parsed === 'object') {
        return parsed;
      }
    }
    return null;
  }
}
