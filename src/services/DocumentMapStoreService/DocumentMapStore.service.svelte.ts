import type {
  ProjectWorkoutPrimaryEndpointGetOptionsBase,
  ProjectWorkoutPrimaryEndpointOptions
} from '@aneuhold/core-ts-api-lib';
import {
  type BaseDocument,
  type BaseDocumentWithAuditDates,
  type DocumentMap,
  DocumentService
} from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';
import type { Updater } from 'svelte/store';
import LoggingService from '$services/LoggingService/Logging.service';
import WorkoutAPIService from '$services/WorkoutAPIService/WorkoutAPI.service';
import LocalData from '$util/LocalData/LocalData';
import AbstractDocumentMapStoreService from './AbstractDocumentMapStore.service';
import type { DocumentInsertOrUpdateInfo, UpsertManyInfo, WorkoutApiInsertKey } from './types';

/**
 * A service which manages a Svelte reactive store that directly maps to a
 * document type in the database. Handles CRUD operations with automatic
 * dual persistence to both local storage and the backend API.
 */
export default abstract class DocumentMapStoreService<
  T extends BaseDocument & BaseDocumentWithAuditDates
> extends AbstractDocumentMapStoreService {
  /**
   * How old a `lastSyncDate` can be and still be sent as `updatedAfter`. Older
   * maps do a full sync instead. This must stay below the TTL of the Atlas
   * index on `deletedDate` (90 days), so a diff never misses a deletion whose
   * soft-deleted document has already expired.
   *
   * 85 days.
   */
  static readonly #diffSyncWindowMs = 85 * 24 * 60 * 60 * 1000;

  readonly #log = LoggingService.createLogger('DocumentMapStoreService.ts');
  #mapState: DocumentMap<T> = $state({});
  #lastSyncDate: Date | undefined;

  /**
   * A derived array of all documents in the map. Only recomputes when
   * documents are added, removed, or the entire map is replaced — not
   * when individual document properties change.
   */
  readonly allDocs: T[] = $derived(
    Object.values(this.#mapState).filter((doc): doc is T => doc !== undefined)
  );

  /**
   * @param workoutApiInsertKey The API key this document type's get / insert /
   *   update / delete operations are staged under (e.g. 'mesocycles')
   * @param localDataKey The `LocalData.storedKeyNames` entry the map and its
   *   `lastSyncDate` are stored under
   */
  constructor(
    private readonly workoutApiInsertKey: WorkoutApiInsertKey,
    private readonly localDataKey: keyof typeof LocalData.storedKeyNames
  ) {
    super();
  }

  /**
   * Returns a single document by ID, or undefined if not found.
   *
   * @param docId The ID of the document to retrieve
   */
  public getDoc(docId: UUID): T | undefined {
    return this.#mapState[docId];
  }

  /**
   * Returns documents matching the given IDs, preserving order and
   * skipping any IDs not found in the map. O(k) where k = ids.length.
   *
   * @param ids The IDs of the documents to retrieve
   */
  public getDocsWithIds(ids: UUID[]): T[] {
    return ids.map((id) => this.#mapState[id]).filter((doc): doc is T => doc !== undefined);
  }

  /**
   * Gets a snapshot of the entire document map.
   */
  public getMap(): Map<UUID, T> {
    const snapshot = $state.snapshot(this.#mapState);
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const map = new Map<UUID, T>();
    Object.values(snapshot).forEach((doc) => {
      if (doc) {
        map.set(doc._id, DocumentService.deepCopy(doc));
      }
    });
    return map;
  }

  /**
   * Adds a document to the local map without triggering persistence.
   * Useful for mocks and tests where you want to populate the store
   * without side effects.
   *
   * @param doc The document to add
   */
  public addDocWithoutPersist(doc: T): void {
    this.#mapState[doc._id] = doc;
  }

  public addDoc(doc: T, get?: ProjectWorkoutPrimaryEndpointOptions['get']): void {
    this.addManyDocs([doc], get);
  }

  public addManyDocs(docs: T[], get?: ProjectWorkoutPrimaryEndpointOptions['get']): void {
    docs.forEach((doc) => {
      this.addDocWithoutPersist(doc);
    });
    this.persistToLocalData();
    this.#persistToDb({ insert: docs, get });
  }

  public updateDoc(
    docId: UUID,
    mutator: Updater<T>,
    get?: ProjectWorkoutPrimaryEndpointOptions['get']
  ): void {
    this.updateManyDocs([docId], mutator, get);
  }

  public updateManyDocs(
    filterOrDocIds: ((currentDoc: T) => boolean) | UUID[],
    mutator: Updater<T>,
    get?: ProjectWorkoutPrimaryEndpointOptions['get']
  ): void {
    const docsToUpdate = this.#updateManyDocsWithoutPersist(filterOrDocIds, mutator);
    this.persistToLocalData();
    this.#persistToDb({ update: docsToUpdate, get });
  }

  public deleteDoc(docId: UUID, get?: ProjectWorkoutPrimaryEndpointOptions['get']): void {
    this.deleteManyDocs([docId], get);
  }

  public deleteManyDocs(docIds: UUID[], get?: ProjectWorkoutPrimaryEndpointOptions['get']): void {
    docIds.forEach((id) => {
      if (!this.#mapState[id]) {
        this.#log.error(`Document with ID ${id} does not exist in the map.`);
        return;
      }
      delete this.#mapState[id];
    });
    this.persistToLocalData();
    this.#persistToDb({ delete: docIds, get });
  }

  public upsertManyDocs(
    upsertInfo: UpsertManyInfo<T>,
    get?: ProjectWorkoutPrimaryEndpointOptions['get']
  ): void {
    const { filter, mutator, newDocs } = upsertInfo;
    newDocs.forEach((doc) => {
      this.addDocWithoutPersist(doc);
    });
    const docsToUpdate = this.#updateManyDocsWithoutPersist(filter, mutator);
    this.persistToLocalData();
    this.#persistToDb({
      insert: newDocs,
      update: docsToUpdate,
      get
    });
  }

  /**
   * Replaces the whole map and its `lastSyncDate`, and persists both to local
   * data, but not to the DB. Without a `lastSyncDate`, the next refresh gets
   * every document of this type.
   *
   * @param newMap The new document map
   * @param lastSyncDate The `syncDate` of the API response the map is current
   *   to, if any
   */
  public override setMap(newMap: DocumentMap<T>, lastSyncDate?: Date): void {
    this.#mapState = newMap;
    this.#lastSyncDate = lastSyncDate;
    this.persistToLocalData();
  }

  public override persistToLocalData(): void {
    void LocalData.setDocumentMap(LocalData.storedKeyNames[this.localDataKey], {
      map: this.#mapState,
      lastSyncDate: this.#lastSyncDate
    });
  }

  public override clearLastSyncDate(): void {
    this.#lastSyncDate = undefined;
    this.persistToLocalData();
  }

  public override getRefreshGetOptions(): NonNullable<ProjectWorkoutPrimaryEndpointOptions['get']> {
    const key = this.workoutApiInsertKey;
    const lastSyncDate = this.#lastSyncDate;
    if (
      lastSyncDate &&
      Date.now() - lastSyncDate.getTime() < DocumentMapStoreService.#diffSyncWindowMs
    ) {
      return { [key]: { updatedAfter: lastSyncDate } };
    }
    return { [key]: { all: true } };
  }

  public override async hydrate(): Promise<boolean> {
    const cached = await LocalData.getDocumentMap<T>(LocalData.storedKeyNames[this.localDataKey]);
    if (!cached) return false;
    this.#mapState = cached.map;
    this.#lastSyncDate = cached.lastSyncDate;
    return true;
  }

  /**
   * Applies document operations to local state (without triggering API persistence)
   * and returns the updated API options object with the corresponding
   * insert/update/delete operations for this document type.
   *
   * @param info The insert/update/delete operations to apply
   * @param apiOptions Optional existing options to extend. If omitted, starts fresh.
   * @returns The updated API options object (same reference if provided, new object if not)
   */
  public prepareDocsForSave(
    info: DocumentInsertOrUpdateInfo<T>,
    apiOptions: ProjectWorkoutPrimaryEndpointOptions = {}
  ): ProjectWorkoutPrimaryEndpointOptions {
    if (info.insert) {
      info.insert.forEach((doc) => this.addDocWithoutPersist(doc));
    }
    if (info.delete) {
      info.delete.forEach((id) => delete this.#mapState[id]);
    }
    this.persistToLocalData();
    this.#prepareForSave(apiOptions, info);
    return apiOptions;
  }

  /**
   * Applies the documents a get returned for this type.
   *
   * @param docs The documents of this type in the output
   * @param getOptions The get options that were sent for this type
   * @param syncDate The `syncDate` of the output
   */
  protected applyApiGetOutput(
    docs: T[] | undefined,
    getOptions: ProjectWorkoutPrimaryEndpointGetOptionsBase | undefined,
    syncDate: Date
  ): void {
    if (!docs || !getOptions) return;
    if (getOptions.all) {
      this.setMap(this.convertDocumentArrayToMap(docs), syncDate);
      return;
    }
    if (getOptions.updatedAfter) {
      docs.forEach((doc) => {
        if (doc.deletedDate) {
          delete this.#mapState[doc._id];
        } else {
          this.#mapState[doc._id] = doc;
        }
      });
    }
    this.#lastSyncDate = syncDate;
    this.persistToLocalData();
  }

  /**
   * Builds a document map keyed by each document's `_id`.
   *
   * @param documents The documents to put in the map
   */
  protected convertDocumentArrayToMap<TDoc extends BaseDocument>(
    documents: TDoc[]
  ): DocumentMap<TDoc> {
    return documents.reduce<DocumentMap<TDoc>>((map, document) => {
      map[document._id] = document;
      return map;
    }, {});
  }

  #updateManyDocsWithoutPersist(
    filterOrDocIds: ((currentDoc: T) => boolean) | UUID[],
    mutator: Updater<T>
  ): T[] {
    let docsToUpdate: T[] = [];
    if (Array.isArray(filterOrDocIds)) {
      const docIds = filterOrDocIds;
      docIds.forEach((docId) => {
        const currentDoc = this.#mapState[docId];
        if (!currentDoc) {
          this.#log.error(`Document with ID ${docId} does not exist in the map.`);
          return;
        }
        docsToUpdate.push(mutator(currentDoc));
      });
    } else {
      docsToUpdate = this.allDocs.filter(filterOrDocIds);
      docsToUpdate.forEach(mutator);
    }
    return docsToUpdate;
  }

  /**
   * Sends this document type's insert / update / delete operations to the
   * workout API.
   *
   * @param info The operations to send
   */
  #persistToDb(info: DocumentInsertOrUpdateInfo<T>): void {
    const options: ProjectWorkoutPrimaryEndpointOptions = {};
    this.#prepareForSave(options, info);
    WorkoutAPIService.queryApi(options);
  }

  /**
   * Stages this document type's insert / update / delete operations on an API
   * options object instead of sending them immediately.
   *
   * @param options The API options to stage the operations on
   * @param info The operations to stage
   */
  #prepareForSave(
    options: ProjectWorkoutPrimaryEndpointOptions,
    info: DocumentInsertOrUpdateInfo<T>
  ): void {
    const key = this.workoutApiInsertKey;
    if (info.insert) {
      // Looks complicated, but it just makes it so the things are additive in the arrrays, and
      // don't overwrite. The info wins over options.
      options.insert = {
        ...options.insert,
        [key]: [...(options.insert?.[key] ?? []), ...info.insert]
      };
    }
    if (info.update) {
      options.update = {
        ...options.update,
        [key]: [...(options.update?.[key] ?? []), ...info.update]
      };
    }
    if (info.delete) {
      options.delete = {
        ...options.delete,
        [key]: [...(options.delete?.[key] ?? []), ...info.delete]
      };
    }
    if (info.get) {
      options.get = { ...options.get, ...info.get };
    }
  }
}
