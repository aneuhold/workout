import { APIErrorCode, APIService } from '@aneuhold/core-ts-api-lib';
import { DocumentService } from '@aneuhold/core-ts-db-lib';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiActivityService from '#services/ApiActivityService/ApiActivity.service.svelte.ts';
import setMapService from '#services/documentMapServices/SetMapService/SetMap.service.svelte.ts';
import MockAPIBackend from '#services/MockBackendService/MockAPIBackend.ts';
import { currentUser } from '#stores/local/currentUser/currentUser.ts';
import { workoutDataReady } from '#stores/session/workoutDataReady.ts';
import WorkoutAPIService from './WorkoutAPI.service.ts';
import workoutAPIQueueService from './WorkoutAPIQueue.service.ts';

describe('Unit Tests', () => {
  describe('WorkoutAPIService', () => {
    let apiBackend: MockAPIBackend;

    beforeEach(() => {
      apiBackend = new MockAPIBackend();
      APIService.setBackend(apiBackend);
      currentUser.setWithoutPropagation({ ...currentUser.get(), accessToken: 'access-token' });
      WorkoutAPIService.reset();
    });

    afterEach(async () => {
      WorkoutAPIService.setApiOutputHandlers([]);
      setMapService.setMap({});
      await workoutAPIQueueService.reset();
      apiActivityService.setIdle();
      vi.restoreAllMocks();
    });

    describe('queryApi', () => {
      describe('when a write fails permanently', () => {
        it('refreshes every document type in full', async () => {
          WorkoutAPIService.setApiOutputHandlers([setMapService]);
          setMapService.setMap({}, new Date());
          apiBackend.queueWorkoutApiResponses(
            MockAPIBackend.createWorkoutApiFailureResponse(APIErrorCode.BadRequest, 400)
          );

          WorkoutAPIService.queryApi({ delete: { sets: [DocumentService.generateID()] } });
          await workoutAPIQueueService.skipWaitsAndProcessRequestsNow();

          expect(apiBackend.sentWorkoutApiRequests.at(-1)).toEqual({
            get: { sets: { all: true } }
          });
        });
      });
    });

    describe('refreshDataIfNeeded', () => {
      it('does not refresh again within the wait', () => {
        const enqueueRequestSpy = vi.spyOn(workoutAPIQueueService, 'enqueueRequest');

        WorkoutAPIService.refreshDataIfNeeded();
        WorkoutAPIService.refreshDataIfNeeded();

        expect(enqueueRequestSpy).toHaveBeenCalledOnce();
      });
    });

    describe('refreshData', () => {
      it('marks the data ready once its get is applied', async () => {
        WorkoutAPIService.refreshData();
        await workoutAPIQueueService.skipWaitsAndProcessRequestsNow();

        expect(get(workoutDataReady)).toBe(true);
      });

      it('does not mark the data ready for a get that is not a refresh', async () => {
        WorkoutAPIService.queryApi({ get: { mesocycles: { all: true } } });
        await workoutAPIQueueService.skipWaitsAndProcessRequestsNow();

        expect(get(workoutDataReady)).toBe(false);
      });
    });
  });
});
