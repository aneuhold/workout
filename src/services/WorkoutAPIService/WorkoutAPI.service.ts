import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';
import type AbstractDocumentMapStoreService from '#services/DocumentMapStoreService/AbstractDocumentMapStore.service.ts';
import LoggingService from '#services/LoggingService/Logging.service.ts';
import updateCheckService from '#services/UpdateCheck.service.svelte.ts';
import { currentUser } from '#stores/local/currentUser/currentUser.ts';
import { workoutDataReady } from '#stores/session/workoutDataReady.ts';
import { PerfMark } from '#util/perfMarks.ts';
import workoutAPIQueueService from './WorkoutAPIQueue.service.ts';

export default class WorkoutAPIService {
  static readonly #log = LoggingService.createLogger('WorkoutAPIService.ts');

  static readonly #secondsToWaitBeforeRefreshing = 10;

  static #lastRefreshTime: number | null = null;
  /**
   * Determines if the initial hydration performance marker has been set yet.
   */
  static #initialHydrationMarked = false;
  /**
   * Whether a refresh was queued. The next get output will set this back to false.
   */
  static #pendingRefresh = false;
  /**
   * The document map services that handle API output, in the order in which
   * they are executed.
   */
  static #apiOutputHandlers: AbstractDocumentMapStoreService[] = [];

  static {
    workoutAPIQueueService.setGetOutputHandler((output, input) => {
      this.#handleOutput(output, input);
      if (this.#pendingRefresh && !this.#initialHydrationMarked) {
        this.#initialHydrationMarked = true;
        performance.mark(PerfMark.HydrationNetworkComplete);
        workoutDataReady.set(true);
      }
      this.#pendingRefresh = false;
    });
    workoutAPIQueueService.setFailedWriteHandler(() => {
      this.#apiOutputHandlers.forEach((handler) => {
        handler.clearLastSyncDate();
      });
      // Refresh data is called here because it only queues a get, which should at least fix what
      // is on screen.
      this.refreshData();
    });
  }

  /**
   * Loads any persisted queue from `LocalData` without sending it. The
   * refresh after login sends it. Call once at app boot, after
   * `LocalData.init()`.
   */
  static async hydrate(): Promise<void> {
    await workoutAPIQueueService.hydrate();
  }

  /**
   * Sets the document map services that apply the output of each get request
   * to app state. Call once at app startup,
   * before any request is queued.
   *
   * @param apiOutputHandlers The services that handle API output, in the order
   *   in which they are executed
   */
  static setApiOutputHandlers(apiOutputHandlers: AbstractDocumentMapStoreService[]): void {
    this.#apiOutputHandlers = apiOutputHandlers;
  }

  /**
   * Inserts, deletes, updates or gets items in the backend.
   *
   * Returns synchronously: writes join the queue immediately and the disk
   * write happens in the background. Gets are merged and sent once no writes
   * are waiting, and only get output is applied to the API output handlers.
   *
   * @param apiOptions The API options that describe the desired operation(s).
   */
  static queryApi(apiOptions: ProjectWorkoutPrimaryEndpointOptions): void {
    workoutAPIQueueService.enqueueRequest(apiOptions);
  }

  /**
   * Sends queued requests now, skipping any backoff wait. Queued requests are
   * sent automatically, so this is only needed when there is a reason to retry
   * early, such as the network coming back.
   */
  static skipWaitsAndProcessRequestsNow(): void {
    void workoutAPIQueueService.skipWaitsAndProcessRequestsNow();
  }

  /**
   * Refreshes the data when the user is logged in and there has been no
   * refresh in the last {@link WorkoutAPIService.#secondsToWaitBeforeRefreshing}
   * seconds.
   */
  static refreshDataIfNeeded(): void {
    if (!currentUser.get().accessToken) return;
    const cutoff = Date.now() - WorkoutAPIService.#secondsToWaitBeforeRefreshing * 1000;
    if (this.#lastRefreshTime && this.#lastRefreshTime >= cutoff) return;
    this.refreshData();
  }

  /**
   * Gets the latest data from the backend and applies it to the stores.
   * Each API output handler contributes its part of the get, so a document
   * type that has synced before only gets what changed since. The first
   * refresh applied after startup or {@link reset} marks the {@link workoutDataReady}.
   */
  static refreshData(): void {
    this.#log.info('Refreshing data...');
    this.#lastRefreshTime = Date.now();
    void updateCheckService.checkForUpdate();

    const get = this.#apiOutputHandlers.reduce<
      NonNullable<ProjectWorkoutPrimaryEndpointOptions['get']>
    >(
      (merged, documentMapStore) => ({ ...merged, ...documentMapStore.getRefreshGetOptions() }),
      {}
    );
    this.#pendingRefresh = true;
    this.queryApi({ get });
  }

  /**
   * Clears in-memory state and the persisted queue, and marks the workout
   * data as not ready until the next refresh response. Call on logout so
   * a different user signing in on the same device doesn't inherit the
   * previous session's queue or see its data.
   */
  static reset(): void {
    this.#lastRefreshTime = null;
    this.#initialHydrationMarked = false;
    this.#pendingRefresh = false;
    workoutDataReady.set(false);
    void workoutAPIQueueService.reset();
  }

  /**
   * Passes the output of a get request to each API output handler, in order.
   *
   * @param output The output of the get request
   * @param input The get request that was sent
   */
  static #handleOutput(
    output: ProjectWorkoutPrimaryOutput,
    input: ProjectWorkoutPrimaryEndpointOptions
  ): void {
    if (this.#apiOutputHandlers.length === 0) {
      this.#log.error('No API output handlers are set, so the API output was not applied.');
      return;
    }
    this.#apiOutputHandlers.forEach((handler) => {
      handler.handleApiOutput(output, input);
    });
  }
}
