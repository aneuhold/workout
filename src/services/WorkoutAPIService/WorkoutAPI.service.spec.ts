import { APIService } from '@aneuhold/core-ts-api-lib';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiActivityService from '$services/ApiActivityService/ApiActivity.service.svelte';
import MockAPIBackend from '$services/MockBackendService/MockAPIBackend';
import { currentUser } from '$stores/local/currentUser/currentUser';
import { workoutDataReady } from '$stores/session/workoutDataReady';
import WorkoutAPIService from './WorkoutAPI.service';
import workoutAPIQueueService from './WorkoutAPIQueue.service';

describe('Unit Tests', () => {
  describe('WorkoutAPIService', () => {
    beforeEach(() => {
      APIService.setBackend(new MockAPIBackend());
      currentUser.setWithoutPropagation({ ...currentUser.get(), accessToken: 'access-token' });
      WorkoutAPIService.reset();
    });

    afterEach(async () => {
      await workoutAPIQueueService.reset();
      apiActivityService.setIdle();
      vi.restoreAllMocks();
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
