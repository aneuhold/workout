import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';
import type { DocumentMap } from '@aneuhold/core-ts-db-lib';

/**
 * The members of a document map store service that don't depend on its
 * document type, so services for different document types share one type.
 *
 * See "Existential types" for more info on why this is needed vs a generic in a type definition.
 * Also this TypeScript issue: https://github.com/microsoft/TypeScript/issues/14466
 */
export default abstract class AbstractDocumentMapStoreService {
  /**
   * Replaces the whole map and its `lastSyncDate`, and persists both to local
   * data, but not to the DB. Without a `lastSyncDate`, the next refresh gets
   * every document of this type.
   *
   * Implementation note: The document type isn't known through this class, so `never` is used.
   *
   * @param newMap The new document map
   * @param lastSyncDate The `syncDate` of the API response the map is current
   *   to, if any
   */
  public abstract setMap(newMap: DocumentMap<never>, lastSyncDate?: Date): void;

  /**
   * Writes this service's current documents to local data.
   */
  public abstract persistToLocalData(): void;

  /**
   * Forgets the `lastSyncDate`, so the next refresh gets every document of
   * this type and replaces the map with it.
   */
  public abstract clearLastSyncDate(): void;

  /**
   * This service's part of the get sent by a refresh.
   */
  public abstract getRefreshGetOptions(): NonNullable<ProjectWorkoutPrimaryEndpointOptions['get']>;

  /**
   * Applies this map's part of the combined output of a processed batch of
   * API requests.
   *
   * @param output The combined output of the batch
   * @param input The combined input across the batch
   */
  public abstract handleApiOutput(
    output: ProjectWorkoutPrimaryOutput,
    input: ProjectWorkoutPrimaryEndpointOptions
  ): void;

  /**
   * Populates the reactive state from local data, if available,
   * without re-persisting. Intended to run once on app startup so the UI
   * can show the last-known-good data before the API responds. Returns
   * true if local data held all of this service's data.
   */
  public abstract hydrate(): Promise<boolean>;
}
