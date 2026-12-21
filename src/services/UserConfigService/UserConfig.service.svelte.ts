import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';
import {
  type DocumentMap,
  WorkoutEntitlement,
  type WorkoutUserConfig,
  WorkoutUserConfigSchema
} from '@aneuhold/core-ts-db-lib';
import type { Updater } from 'svelte/store';
import AbstractDocumentMapStoreService from '#services/DocumentMapStoreService/AbstractDocumentMapStore.service.ts';
import LoggingService from '#services/LoggingService/Logging.service.ts';
import WorkoutAPIService from '#services/WorkoutAPIService/WorkoutAPI.service.ts';
import { currentUser } from '#stores/local/currentUser/currentUser.ts';
import LocalData from '#util/LocalData/LocalData.ts';

/**
 * Holds the signed-in user's {@link WorkoutUserConfig}, persisted to local
 * data and refreshed from the API.
 */
class UserConfigService extends AbstractDocumentMapStoreService {
  readonly #log = LoggingService.createLogger('UserConfigService');
  #config: WorkoutUserConfig | null = $state(null);

  /**
   * The config of the signed-in user. Throws when it has not been loaded.
   */
  get config(): WorkoutUserConfig {
    const config = this.#getCurrentConfig();
    if (!config) {
      throw new Error('The signed-in user has no loaded config.');
    }
    return config;
  }

  /**
   * The signed-in user's entitlements, each true while it is unexpired. This is helpful for quick
   * true/false checks. To get full info, use `config`.
   */
  get entitlements(): Record<WorkoutEntitlement, boolean> {
    return { [WorkoutEntitlement.Supporter]: this.#holds(WorkoutEntitlement.Supporter) };
  }

  /**
   * Replaces the config and persists it to local data, without sending it to
   * the API.
   *
   * @param config The new config, or null to clear it
   */
  setWithoutApiPersist(config: WorkoutUserConfig | null): void {
    this.#config = config;
    this.persistToLocalData();
  }

  /**
   * Updates the signed-in user's config, persists it to local data, and sends
   * it to the API. Does nothing when that config has not been loaded.
   *
   * @param updater Returns the updated config
   */
  update(updater: Updater<WorkoutUserConfig>): void {
    this.updateWithoutApiPersist(updater);
    const config = this.#getCurrentConfig();
    if (!config) return;
    WorkoutAPIService.queryApi({ update: { userConfig: config } });
  }

  /**
   * Updates the signed-in user's config and persists it to local data,
   * without sending it to the API. Does nothing when that config has not been
   * loaded.
   *
   * @param updater Returns the updated config
   */
  updateWithoutApiPersist(updater: Updater<WorkoutUserConfig>): void {
    const config = this.#getCurrentConfig();
    if (!config) return;
    this.setWithoutApiPersist(updater(config));
  }

  /**
   * Does nothing: the config is always fetched in full, so it has no
   * `lastSyncDate`.
   */
  public override clearLastSyncDate(): void {}

  public override persistToLocalData(): void {
    void LocalData.setWorkoutUserConfig(this.#config);
  }

  /**
   * Replaces the config with the one in the map, or clears it when the map is
   * empty, and persists it to local data without sending it to the API. The
   * config is always fetched in full, so it has no `lastSyncDate`.
   *
   * @param newMap A map holding at most the signed-in user's config
   */
  public override setMap(newMap: DocumentMap<WorkoutUserConfig>): void {
    this.setWithoutApiPersist(Object.values(newMap)[0] ?? null);
  }

  public override handleApiOutput(
    output: ProjectWorkoutPrimaryOutput,
    input: ProjectWorkoutPrimaryEndpointOptions
  ): void {
    if (!output.userConfig || !input.get?.userConfig) return;
    const result = WorkoutUserConfigSchema.safeParse(output.userConfig);
    if (!result.success) {
      this.#log.error('The API returned an invalid user config.', result.error);
      return;
    }
    this.setWithoutApiPersist(result.data);
  }

  public override getRefreshGetOptions(): NonNullable<ProjectWorkoutPrimaryEndpointOptions['get']> {
    return { userConfig: true };
  }

  /**
   * Loads the cached config. A cached config that no longer matches the schema
   * counts as a cache miss.
   */
  public override async hydrate(): Promise<boolean> {
    const result = WorkoutUserConfigSchema.safeParse(await LocalData.getWorkoutUserConfig());
    if (!result.success) return false;
    this.#config = result.data;
    return true;
  }

  /**
   * The config of the signed-in user, or undefined when it has not been loaded.
   */
  #getCurrentConfig(): WorkoutUserConfig | undefined {
    const { userId } = currentUser.get();
    return this.#config?.userId === userId ? this.#config : undefined;
  }

  /**
   * Whether the signed-in user's config has the entitlement unexpired.
   *
   * @param entitlement The entitlement to check.
   */
  #holds(entitlement: WorkoutEntitlement): boolean {
    const expiresAt = this.#getCurrentConfig()?.entitlements[entitlement]?.expiresAt;
    return !!expiresAt && expiresAt.getTime() > Date.now();
  }
}

const userConfigService = new UserConfigService();
export default userConfigService;
