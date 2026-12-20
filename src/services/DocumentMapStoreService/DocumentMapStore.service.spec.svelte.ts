import type {
  ProjectWorkoutPrimaryEndpointOptions,
  ProjectWorkoutPrimaryOutput
} from '@aneuhold/core-ts-api-lib';
import { DocumentService, type WorkoutSet } from '@aneuhold/core-ts-db-lib';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import setMapServiceMock from '$services/documentMapServices/SetMapService/SetMap.service.mock';
import type { AddMockSetInfo } from '$services/documentMapServices/SetMapService/SetMap.service.mock.types';
import WorkoutAPIService from '$services/WorkoutAPIService/WorkoutAPI.service';
import LocalData from '$util/LocalData/LocalData';
import DocumentMapStoreService from './DocumentMapStore.service.svelte';
import type { WorkoutApiInsertKey } from './types';

/**
 * A set map service whose `handleApiOutput` applies the sets in the output,
 * as the real map services do.
 */
class TestSetMapService extends DocumentMapStoreService<WorkoutSet> {
  override handleApiOutput(
    output: ProjectWorkoutPrimaryOutput,
    input: ProjectWorkoutPrimaryEndpointOptions
  ): void {
    this.applyApiGetOutput(output.sets, input.get?.sets, output.syncDate);
  }
}

describe('DocumentMapStoreService', () => {
  let service: TestSetMapService;
  let queryApiSpy: MockInstance<(apiOptions: ProjectWorkoutPrimaryEndpointOptions) => void>;
  let setDocumentMapSpy: MockInstance<typeof LocalData.setDocumentMap>;
  let getDocumentMapSpy: MockInstance<typeof LocalData.getDocumentMap>;
  let doc1: WorkoutSet;
  let doc2: WorkoutSet;

  const testKey: WorkoutApiInsertKey = 'sets';
  const otherKey: WorkoutApiInsertKey = 'sessionExercises';
  const testLocalDataKey = 'setMap';
  const setInfo: AddMockSetInfo = {
    workoutExerciseId: DocumentService.generateID(),
    workoutSessionId: DocumentService.generateID(),
    workoutSessionExerciseId: DocumentService.generateID()
  };

  function createTestSet(actualReps?: number): WorkoutSet {
    return setMapServiceMock.createSet({ ...setInfo, actualReps });
  }

  beforeEach(() => {
    setDocumentMapSpy = vi.spyOn(LocalData, 'setDocumentMap').mockResolvedValue(undefined);
    getDocumentMapSpy = vi.spyOn(LocalData, 'getDocumentMap').mockResolvedValue(null);
    queryApiSpy = vi.spyOn(WorkoutAPIService, 'queryApi').mockImplementation(() => undefined);
    service = new TestSetMapService(testKey, testLocalDataKey);

    doc1 = createTestSet(10);
    doc2 = createTestSet(20);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize with empty values', () => {
    expect(service.allDocs).toEqual([]);
  });

  it('should add a document', () => {
    service.addDoc(doc1);
    expect(service.getDoc(doc1._id)).toEqual(doc1);
    expect(queryApiSpy).toHaveBeenCalledWith({ insert: { [testKey]: [doc1] } });
    expect(setDocumentMapSpy).toHaveBeenCalled();
  });

  it('should update a document', () => {
    service.addDoc(doc1);
    queryApiSpy.mockClear();
    setDocumentMapSpy.mockClear();

    service.updateDoc(doc1._id, (doc) => {
      doc.actualReps = 15;
      return doc;
    });

    expect(service.getDoc(doc1._id)?.actualReps).toBe(15);
    expect(queryApiSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        update: { [testKey]: [expect.objectContaining({ actualReps: 15 })] }
      })
    );
    expect(setDocumentMapSpy).toHaveBeenCalled();
  });

  it('should update many documents', () => {
    service.addDoc(doc1);
    service.addDoc(doc2);
    queryApiSpy.mockClear();

    service.updateManyDocs(
      (doc) => doc.workoutSessionId === setInfo.workoutSessionId,
      (doc) => {
        doc.actualReps = (doc.actualReps ?? 0) * 2;
        return doc;
      }
    );

    expect(service.getDoc(doc1._id)?.actualReps).toBe(20);
    expect(service.getDoc(doc2._id)?.actualReps).toBe(40);
    expect(queryApiSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        update: {
          [testKey]: expect.arrayContaining([
            expect.objectContaining({ _id: doc1._id, actualReps: 20 }),
            expect.objectContaining({ _id: doc2._id, actualReps: 40 })
          ])
        }
      })
    );
  });

  it('should delete a document', () => {
    service.addDoc(doc1);
    queryApiSpy.mockClear();

    service.deleteDoc(doc1._id);

    expect(service.getDoc(doc1._id)).toBeUndefined();
    expect(queryApiSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        delete: { [testKey]: [doc1._id] }
      })
    );
  });

  it('should upsert many documents', () => {
    service.addDoc(doc1);
    queryApiSpy.mockClear();

    const doc3 = createTestSet(30);

    service.upsertManyDocs({
      filter: (doc) => doc._id === doc1._id,
      mutator: (doc) => {
        doc.actualReps = 99;
        return doc;
      },
      newDocs: [doc3]
    });

    expect(service.getDoc(doc1._id)?.actualReps).toBe(99);
    expect(service.getDoc(doc3._id)).toEqual(doc3);

    expect(queryApiSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        insert: { [testKey]: [doc3] },
        update: { [testKey]: [expect.objectContaining({ _id: doc1._id, actualReps: 99 })] }
      })
    );
  });

  it('should return an empty map initially from getMap', () => {
    const map = service.getMap();
    expect(map.size).toBe(0);
  });

  it('should return a map with all added documents from getMap', () => {
    service.addDoc(doc1);
    service.addDoc(doc2);

    const map = service.getMap();
    expect(map.get(doc1._id)).toEqual(doc1);
    expect(map.get(doc2._id)).toEqual(doc2);
  });

  it('should return a deep copy from getMap so mutations do not affect the store', () => {
    service.addDoc(doc1);

    const map = service.getMap();
    const docInMap = map.get(doc1._id);
    expect(docInMap).toBeDefined();
    if (docInMap) {
      docInMap.actualReps = 999;
    }

    expect(service.getDoc(doc1._id)?.actualReps).toBe(10);
  });

  it('should set map', () => {
    const newMap = { [doc1._id]: doc1, [doc2._id]: doc2 };
    service.setMap(newMap);

    expect(service.getDoc(doc1._id)).toEqual(doc1);
    expect(service.getDoc(doc2._id)).toEqual(doc2);
    expect(service.allDocs).toHaveLength(2);
    expect(setDocumentMapSpy).toHaveBeenCalled();
    // setMap does NOT persist to DB
    expect(queryApiSpy).not.toHaveBeenCalled();
  });

  describe('prepareDocsForSave', () => {
    it('should stage an insert under the document type key', () => {
      const options = service.prepareDocsForSave({ insert: [doc1] });

      expect(options.insert?.[testKey]).toEqual([doc1]);
    });

    it('should append inserts across repeated calls instead of overwriting', () => {
      const options = service.prepareDocsForSave({ insert: [doc1] });
      service.prepareDocsForSave({ insert: [doc2] }, options);

      expect(options.insert?.[testKey]).toEqual([doc1, doc2]);
    });

    it('should append updates across repeated calls', () => {
      const options = service.prepareDocsForSave({ update: [doc1] });
      service.prepareDocsForSave({ update: [doc2] }, options);

      expect(options.update?.[testKey]).toEqual([doc1, doc2]);
    });

    it('should append deletes across repeated calls', () => {
      const options = service.prepareDocsForSave({ delete: [doc1._id] });
      service.prepareDocsForSave({ delete: [doc2._id] }, options);

      expect(options.delete?.[testKey]).toEqual([doc1._id, doc2._id]);
    });

    it('should keep operations for different document types independent', () => {
      const otherService = new TestSetMapService(otherKey, testLocalDataKey);

      const options = service.prepareDocsForSave({ insert: [doc1] });
      otherService.prepareDocsForSave({ insert: [doc2] }, options);

      expect(options.insert?.[testKey]).toEqual([doc1]);
      expect(options.insert?.[otherKey]).toEqual([doc2]);
    });

    it('should merge get options rather than replacing them', () => {
      const options = service.prepareDocsForSave({ get: { exerciseCTOs: { all: true } } });
      service.prepareDocsForSave({ get: { muscleGroupVolumeCTOs: { all: true } } }, options);

      expect(options.get?.exerciseCTOs).toEqual({ all: true });
      expect(options.get?.muscleGroupVolumeCTOs).toEqual({ all: true });
    });
  });

  describe('allDocs $derived reactivity', () => {
    it('should compute once on initial subscription', () => {
      const cleanup = $effect.root(() => {
        service.addDocWithoutPersist(doc1);
        let computeCount = 0;
        let docs: WorkoutSet[] = [];

        $effect(() => {
          docs = service.allDocs;
          computeCount++;
        });

        flushSync();
        expect(computeCount).toBe(1);
        expect(docs).toHaveLength(1);
      });
      cleanup();
    });

    it('should NOT recompute when a property within a document changes', () => {
      const cleanup = $effect.root(() => {
        service.addDocWithoutPersist(doc1);
        let computeCount = 0;

        $effect(() => {
          const docs = service.allDocs;
          expect(docs).toBeDefined();
          computeCount++;
        });

        flushSync();
        expect(computeCount).toBe(1);

        service.updateDoc(doc1._id, (d) => {
          d.actualReps = 999;
          return d;
        });
        flushSync();

        expect(service.getDoc(doc1._id)?.actualReps).toBe(999);
        expect(computeCount).toBe(1);
      });
      cleanup();
    });

    it('should recompute when a document is added', () => {
      const cleanup = $effect.root(() => {
        service.addDocWithoutPersist(doc1);
        let computeCount = 0;
        let docs: WorkoutSet[] = [];

        $effect(() => {
          docs = service.allDocs;
          computeCount++;
        });

        flushSync();
        expect(computeCount).toBe(1);

        service.addDocWithoutPersist(doc2);
        flushSync();

        expect(computeCount).toBe(2);
        expect(docs).toHaveLength(2);
      });
      cleanup();
    });

    it('should recompute when a document is removed', () => {
      const cleanup = $effect.root(() => {
        service.addDocWithoutPersist(doc1);
        service.addDocWithoutPersist(doc2);
        let computeCount = 0;
        let docs: WorkoutSet[] = [];

        $effect(() => {
          docs = service.allDocs;
          computeCount++;
        });

        flushSync();
        expect(computeCount).toBe(1);

        service.deleteDoc(doc1._id);
        flushSync();

        expect(computeCount).toBe(2);
        expect(docs).toHaveLength(1);
      });
      cleanup();
    });

    it('should recompute when the entire map is replaced via setMap', () => {
      const cleanup = $effect.root(() => {
        service.addDocWithoutPersist(doc1);
        let computeCount = 0;
        let docs: WorkoutSet[] = [];

        $effect(() => {
          docs = service.allDocs;
          computeCount++;
        });

        flushSync();
        expect(computeCount).toBe(1);

        service.setMap({ [doc2._id]: doc2 });
        flushSync();

        expect(computeCount).toBe(2);
        expect(docs).toHaveLength(1);
        expect(docs[0]._id).toBe(doc2._id);
      });
      cleanup();
    });
  });

  describe('hydrate', () => {
    it('should populate the map from local data when a map is stored', async () => {
      getDocumentMapSpy.mockResolvedValue({ map: { [doc1._id]: doc1, [doc2._id]: doc2 } });

      const cached = await service.hydrate();

      expect(cached).toBe(true);
      expect(getDocumentMapSpy).toHaveBeenCalledExactlyOnceWith(LocalData.storedKeyNames.setMap);
      expect(service.getDoc(doc1._id)).toEqual(doc1);
      expect(service.getDoc(doc2._id)).toEqual(doc2);
      expect(service.allDocs).toHaveLength(2);
    });

    it('should restore the stored lastSyncDate', async () => {
      const lastSyncDate = new Date();
      getDocumentMapSpy.mockResolvedValue({ map: {}, lastSyncDate });

      await service.hydrate();

      expect(service.getRefreshGetOptions()).toEqual({
        [testKey]: { updatedAfter: lastSyncDate }
      });
    });

    it('should be a no-op when nothing is stored', async () => {
      const cached = await service.hydrate();

      expect(cached).toBe(false);
      expect(service.allDocs).toEqual([]);
    });

    it('should not persist when hydrating', async () => {
      getDocumentMapSpy.mockResolvedValue({ map: { [doc1._id]: doc1 } });

      await service.hydrate();

      expect(setDocumentMapSpy).not.toHaveBeenCalled();
    });
  });

  describe('getRefreshGetOptions', () => {
    const dayMs = 24 * 60 * 60 * 1000;

    it('should get all documents before any sync', () => {
      expect(service.getRefreshGetOptions()).toEqual({ [testKey]: { all: true } });
    });

    it('should get only changed documents when the lastSyncDate is inside the window', () => {
      const syncDate = new Date(Date.now() - 30 * dayMs);
      service.setMap({}, syncDate);

      expect(service.getRefreshGetOptions()).toEqual({ [testKey]: { updatedAfter: syncDate } });
    });

    it('should get all documents when the lastSyncDate is outside the window', () => {
      service.setMap({}, new Date(Date.now() - 89 * dayMs));

      expect(service.getRefreshGetOptions()).toEqual({ [testKey]: { all: true } });
    });
  });

  describe('handleApiOutput', () => {
    const syncDate = new Date();
    const lastSyncDate = new Date(syncDate.getTime() - 60 * 60 * 1000);

    it('should replace the map on a full get', () => {
      service.addDocWithoutPersist(createTestSet());
      const newSet = createTestSet();

      service.handleApiOutput({ sets: [newSet], syncDate }, { get: { sets: { all: true } } });

      expect(service.allDocs).toEqual([newSet]);
    });

    it('should upsert documents on a diff get', () => {
      const changedSet = createTestSet();
      const unchangedSet = createTestSet();
      const newSet = createTestSet();
      service.addDocWithoutPersist(changedSet);
      service.addDocWithoutPersist(unchangedSet);

      service.handleApiOutput(
        { sets: [{ ...changedSet, actualReps: 12 }, newSet], syncDate },
        { get: { sets: { updatedAfter: lastSyncDate } } }
      );

      expect(service.getDoc(changedSet._id)?.actualReps).toBe(12);
      expect(service.getDoc(unchangedSet._id)).toEqual(unchangedSet);
      expect(service.getDoc(newSet._id)).toEqual(newSet);
    });

    it('should remove soft-deleted documents on a diff get', () => {
      const deletedSet = createTestSet();
      const keptSet = createTestSet();
      service.addDocWithoutPersist(deletedSet);
      service.addDocWithoutPersist(keptSet);

      service.handleApiOutput(
        { sets: [{ ...deletedSet, deletedDate: new Date() }], syncDate },
        { get: { sets: { updatedAfter: lastSyncDate } } }
      );

      expect(service.allDocs).toEqual([keptSet]);
    });

    it('should persist the map with the response syncDate and use it for the next diff', () => {
      const set = createTestSet();

      service.handleApiOutput({ sets: [set], syncDate }, { get: { sets: { all: true } } });

      expect(setDocumentMapSpy).toHaveBeenCalledWith(LocalData.storedKeyNames.setMap, {
        map: { [set._id]: set },
        lastSyncDate: syncDate
      });
      expect(service.getRefreshGetOptions()).toEqual({ sets: { updatedAfter: syncDate } });
    });
  });

  describe('clearLastSyncDate', () => {
    it('should keep the map, persist it without a lastSyncDate, and get all documents next', () => {
      service.setMap({ [doc1._id]: doc1 }, new Date());

      service.clearLastSyncDate();

      expect(service.allDocs).toEqual([doc1]);
      expect(setDocumentMapSpy).toHaveBeenLastCalledWith(LocalData.storedKeyNames.setMap, {
        map: { [doc1._id]: doc1 },
        lastSyncDate: undefined
      });
      expect(service.getRefreshGetOptions()).toEqual({ [testKey]: { all: true } });
    });
  });

  describe('setMap', () => {
    it('should clear the lastSyncDate when none is given', () => {
      service.setMap({ [doc1._id]: doc1 }, new Date());

      service.setMap({ [doc2._id]: doc2 });

      expect(service.getRefreshGetOptions()).toEqual({ [testKey]: { all: true } });
    });

    it('should persist the map together with the given lastSyncDate', () => {
      const lastSyncDate = new Date();

      service.setMap({ [doc1._id]: doc1 }, lastSyncDate);

      expect(setDocumentMapSpy).toHaveBeenCalledWith(LocalData.storedKeyNames.setMap, {
        map: { [doc1._id]: doc1 },
        lastSyncDate
      });
      expect(service.getRefreshGetOptions()).toEqual({
        [testKey]: { updatedAfter: lastSyncDate }
      });
    });
  });
});
