import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import mockBackendService from '#services/MockBackendService/MockBackend.service.ts';
import MockDataService from '#services/MockDataService/MockData.service.ts';
import WorkoutAPIService from '#services/WorkoutAPIService/WorkoutAPI.service.ts';
import mesocycleMapServiceMock from './MesocycleMap.service.mock.ts';
import mesocycleMapService from './MesocycleMap.service.svelte.ts';

describe('Unit Tests', () => {
  beforeEach(() => {
    mockBackendService.setupGlobalMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('categorizedMesocycles', () => {
    it('should return null active and empty arrays when no mesocycles exist', () => {
      MockDataService.setupBaseData();

      const { active, past, future } = mesocycleMapService.categorizedMesocycles;

      expect(active).toBeNull();
      expect(past).toHaveLength(0);
      expect(future).toHaveLength(0);
    });

    it('should partition mesocycles into active, past, and future', () => {
      const baseData = MockDataService.setupBaseData();

      // Past mesocycle (completed)
      const pastData = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Past Block',
        startDate: new Date('2025-10-01T00:00:00.000Z'),
        completedSessionCount: 20,
        completedDate: new Date('2025-11-01T00:00:00.000Z')
      });

      // Active mesocycle (in progress, no completedDate)
      const activeData = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Active Block',
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount: 5
      });

      // Future mesocycle (no completedDate, created after active)
      const futureData = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Future Block',
        startDate: new Date('2026-04-01T00:00:00.000Z'),
        completedSessionCount: 0
      });

      const { active, past, future } = mesocycleMapService.categorizedMesocycles;

      expect(active?._id).toBe(activeData.mesocycle._id);
      expect(past).toHaveLength(1);
      expect(past[0]._id).toBe(pastData.mesocycle._id);
      expect(future).toHaveLength(1);
      expect(future[0]._id).toBe(futureData.mesocycle._id);
    });

    it('should only have one active mesocycle (the first without completedDate)', () => {
      const baseData = MockDataService.setupBaseData();

      // Two mesocycles without completedDate — first should be active, second future
      const firstData = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'First Block',
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount: 3
      });

      const secondData = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Second Block',
        startDate: new Date('2026-03-01T00:00:00.000Z'),
        completedSessionCount: 0
      });

      const { active, future } = mesocycleMapService.categorizedMesocycles;

      expect(active?._id).toBe(firstData.mesocycle._id);
      expect(future).toHaveLength(1);
      expect(future[0]._id).toBe(secondData.mesocycle._id);
    });

    it('should sort past mesocycles by completedDate descending', () => {
      const baseData = MockDataService.setupBaseData();

      const olderPast = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Older Past',
        startDate: new Date('2025-06-01T00:00:00.000Z'),
        completedSessionCount: 20,
        completedDate: new Date('2025-07-01T00:00:00.000Z')
      });

      const newerPast = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Newer Past',
        startDate: new Date('2025-09-01T00:00:00.000Z'),
        completedSessionCount: 20,
        completedDate: new Date('2025-10-01T00:00:00.000Z')
      });

      const { past } = mesocycleMapService.categorizedMesocycles;

      expect(past).toHaveLength(2);
      expect(past[0]._id).toBe(newerPast.mesocycle._id);
      expect(past[1]._id).toBe(olderPast.mesocycle._id);
    });

    it('should sort future mesocycles by effective start date ascending', () => {
      const baseData = MockDataService.setupBaseData();

      // Active mesocycle
      mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Active',
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount: 3
      });

      // Two future mesocycles — later start date first in insertion order
      const laterFuture = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Later Future',
        startDate: new Date('2026-06-01T00:00:00.000Z'),
        completedSessionCount: 0
      });

      const soonerFuture = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        title: 'Sooner Future',
        startDate: new Date('2026-04-01T00:00:00.000Z'),
        completedSessionCount: 0
      });

      const { future } = mesocycleMapService.categorizedMesocycles;

      expect(future).toHaveLength(2);
      expect(future[0]._id).toBe(soonerFuture.mesocycle._id);
      expect(future[1]._id).toBe(laterFuture.mesocycle._id);
    });
  });

  describe('endMesocycle', () => {
    it('should set completedDate to the last completed session date', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount: sessionsPerMicrocycle,
        sessionsPerMicrocycle
      });

      const completedSessions = data.sessions.filter((s) => s.complete);
      const expectedDate = new Date(
        Math.max(...completedSessions.map((s) => new Date(s.startTime).getTime()))
      );

      const queryApiSpy = vi.spyOn(WorkoutAPIService, 'queryApi');
      mesocycleMapService.endMesocycle(data.mesocycle._id);

      const updatedMesocycle = mesocycleMapService.getDoc(data.mesocycle._id);
      expect(updatedMesocycle?.completedDate).toBeDefined();
      expect(updatedMesocycle?.completedDate?.getTime()).toBe(expectedDate.getTime());

      expect(queryApiSpy).toHaveBeenCalledOnce();
    });

    it('should delete all incomplete sessions and their children', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const completedSessionCount = sessionsPerMicrocycle;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle
      });

      const incompleteSessions = data.sessions.filter((s) => !s.complete);
      const incompleteSessionIds = new Set(incompleteSessions.map((s) => s._id));
      const incompleteSessionExercises = data.sessionExercises.filter((se) =>
        incompleteSessionIds.has(se.workoutSessionId)
      );
      const incompleteSessionExerciseIds = new Set(incompleteSessionExercises.map((se) => se._id));
      const incompleteSets = data.sets.filter((s) =>
        incompleteSessionExerciseIds.has(s.workoutSessionExerciseId)
      );

      expect(incompleteSessions.length).toBeGreaterThan(0);

      mesocycleMapService.endMesocycle(data.mesocycle._id);

      // Verify the docs are in the associated docs (i.e. not deleted)
      const updatedDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(
        data.mesocycle._id
      );

      // No incomplete sessions should remain
      for (const session of updatedDocs.sessions) {
        expect(session.complete).toBe(true);
      }

      // No children of incomplete sessions should remain
      for (const se of incompleteSessionExercises) {
        expect(updatedDocs.sessionExercises.find((d) => d._id === se._id)).toBeUndefined();
      }
      for (const s of incompleteSets) {
        expect(updatedDocs.sets.find((d) => d._id === s._id)).toBeUndefined();
      }
    });

    it('should delete microcycles whose sessions are ALL incomplete', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const completedSessionCount = sessionsPerMicrocycle;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle,
        microcycleCount: 3
      });

      // Identify microcycles where ALL sessions are incomplete
      const incompleteSessionIds = new Set(
        data.sessions.filter((s) => !s.complete).map((s) => s._id)
      );
      const microcyclesExpectedDeleted = data.microcycles.filter((mc) => {
        const mcSessions = data.sessions.filter((s) => s.workoutMicrocycleId === mc._id);
        return mcSessions.length > 0 && mcSessions.every((s) => incompleteSessionIds.has(s._id));
      });

      expect(microcyclesExpectedDeleted.length).toBeGreaterThan(0);

      mesocycleMapService.endMesocycle(data.mesocycle._id);

      const updatedDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(
        data.mesocycle._id
      );

      for (const mc of microcyclesExpectedDeleted) {
        expect(updatedDocs.microcycles.find((d) => d._id === mc._id)).toBeUndefined();
      }
    });

    it('should preserve completed sessions, their children, and their microcycles', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const completedSessionCount = sessionsPerMicrocycle;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle,
        microcycleCount: 3
      });

      const completedSessions = data.sessions.filter((s) => s.complete);
      const completedSessionIds = new Set(completedSessions.map((s) => s._id));
      const completedSessionExercises = data.sessionExercises.filter((se) =>
        completedSessionIds.has(se.workoutSessionId)
      );
      const completedSessionExerciseIds = new Set(completedSessionExercises.map((se) => se._id));
      const completedSets = data.sets.filter((s) =>
        completedSessionExerciseIds.has(s.workoutSessionExerciseId)
      );

      mesocycleMapService.endMesocycle(data.mesocycle._id);

      const updatedDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(
        data.mesocycle._id
      );

      // All completed sessions should still exist
      for (const session of completedSessions) {
        expect(updatedDocs.sessions.find((s) => s._id === session._id)).toBeDefined();
      }

      // All children of completed sessions should still exist
      for (const se of completedSessionExercises) {
        expect(updatedDocs.sessionExercises.find((d) => d._id === se._id)).toBeDefined();
      }
      for (const s of completedSets) {
        expect(updatedDocs.sets.find((d) => d._id === s._id)).toBeDefined();
      }
    });
  });

  describe('initiateEarlyDeload', () => {
    it('should delete all incomplete sessions and their children', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const completedSessionCount = sessionsPerMicrocycle * 2;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle,
        microcycleCount: 4
      });

      const incompleteSessions = data.sessions.filter((s) => !s.complete);
      expect(incompleteSessions.length).toBeGreaterThan(0);

      const deloadStartDate = new Date(data.microcycles[2].startDate);
      mesocycleMapService.initiateEarlyDeload(data.mesocycle._id, deloadStartDate);

      const updatedDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(
        data.mesocycle._id
      );

      // None of the original incomplete sessions should remain
      for (const session of incompleteSessions) {
        expect(updatedDocs.sessions.find((s) => s._id === session._id)).toBeUndefined();
      }
    });

    it('should generate a deload microcycle with reduced sets and reps', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const completedSessionCount = sessionsPerMicrocycle * 2;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle,
        microcycleCount: 4
      });

      // Snapshot the last completed microcycle's session exercises and sets
      const lastCompletedMc = data.microcycles[1];
      const lastMcSessionIds = new Set(
        data.sessions.filter((s) => s.workoutMicrocycleId === lastCompletedMc._id).map((s) => s._id)
      );
      const lastMcSessionExercises = data.sessionExercises.filter((se) =>
        lastMcSessionIds.has(se.workoutSessionId)
      );
      const lastMcSets = data.sets.filter((s) => lastMcSessionIds.has(s.workoutSessionId));

      // Build a map of exerciseId → { setCount, firstSetReps } for the last microcycle
      const prevExerciseStats = new Map<string, { setCount: number; firstSetReps: number }>();
      for (const se of lastMcSessionExercises) {
        const seSets = lastMcSets.filter((s) => s.workoutSessionExerciseId === se._id);
        if (seSets.length > 0 && !prevExerciseStats.has(se.workoutExerciseId)) {
          prevExerciseStats.set(se.workoutExerciseId, {
            setCount: seSets.length,
            firstSetReps: seSets[0].plannedReps ?? 0
          });
        }
      }

      const originalSessionIds = new Set(data.sessions.map((s) => s._id));

      const deloadStartDate = new Date(data.microcycles[2].startDate);
      mesocycleMapService.initiateEarlyDeload(data.mesocycle._id, deloadStartDate);

      const updatedDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(
        data.mesocycle._id
      );

      // Deload sessions and sets
      const deloadSessions = updatedDocs.sessions.filter((s) => !originalSessionIds.has(s._id));
      expect(deloadSessions.length).toBeGreaterThan(0);

      const deloadSessionIds = new Set(deloadSessions.map((s) => s._id));
      const deloadSessionExercises = updatedDocs.sessionExercises.filter((se) =>
        deloadSessionIds.has(se.workoutSessionId)
      );
      const deloadSets = updatedDocs.sets.filter((s) => deloadSessionIds.has(s.workoutSessionId));

      // Deload sets should have null plannedRir
      expect(deloadSets.length).toBeGreaterThan(0);
      for (const set of deloadSets) {
        expect(set.plannedRir).toBeNull();
      }

      // Each deload exercise should have fewer sets and fewer first-set reps
      // than the same exercise in the previous microcycle
      let comparisons = 0;
      for (const se of deloadSessionExercises) {
        const prev = prevExerciseStats.get(se.workoutExerciseId);
        if (!prev) continue;

        const seSets = deloadSets.filter((s) => s.workoutSessionExerciseId === se._id);
        if (seSets.length === 0) continue;

        expect(seSets.length).toBeLessThan(prev.setCount);
        expect(seSets[0].plannedReps).toBeLessThan(prev.firstSetReps);
        comparisons++;
      }

      // Ensure we actually compared at least one exercise
      expect(comparisons).toBeGreaterThan(0);
    });

    it('should preserve completed data', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const completedSessionCount = sessionsPerMicrocycle * 2;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle,
        microcycleCount: 4
      });

      const completedSessions = data.sessions.filter((s) => s.complete);

      const deloadStartDate = new Date(data.microcycles[2].startDate);
      mesocycleMapService.initiateEarlyDeload(data.mesocycle._id, deloadStartDate);

      const updatedDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(
        data.mesocycle._id
      );

      // All completed sessions should still exist
      for (const session of completedSessions) {
        expect(updatedDocs.sessions.find((s) => s._id === session._id)).toBeDefined();
      }
    });

    it('should call WorkoutAPIService.queryApi exactly once', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      const completedSessionCount = sessionsPerMicrocycle * 2;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle,
        microcycleCount: 4
      });

      const queryApiSpy = vi.spyOn(WorkoutAPIService, 'queryApi');

      const deloadStartDate = new Date(data.microcycles[2].startDate);
      mesocycleMapService.initiateEarlyDeload(data.mesocycle._id, deloadStartDate);

      expect(queryApiSpy).toHaveBeenCalledOnce();
    });

    it('should handle partially-complete microcycle by setting completedDate and pruning sessionOrder', () => {
      const baseData = MockDataService.setupBaseData();
      const sessionsPerMicrocycle = 5;
      // 8 completed = microcycle 1 fully complete (5) + microcycle 2 partially complete (3/5)
      const completedSessionCount = sessionsPerMicrocycle + 3;
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount,
        sessionsPerMicrocycle,
        microcycleCount: 4
      });

      // Verify precondition: microcycle 2 has a mix of complete and incomplete sessions
      const mc2Sessions = data.sessions.filter(
        (s) => s.workoutMicrocycleId === data.microcycles[1]._id
      );
      const mc2Complete = mc2Sessions.filter((s) => s.complete);
      const mc2Incomplete = mc2Sessions.filter((s) => !s.complete);
      expect(mc2Complete.length).toBe(3);
      expect(mc2Incomplete.length).toBe(2);

      const deloadStartDate = new Date(data.microcycles[2].startDate);

      // Should not throw — previously this would crash with
      // "Microcycle has started but is not complete"
      expect(() => {
        mesocycleMapService.initiateEarlyDeload(data.mesocycle._id, deloadStartDate);
      }).not.toThrow();

      const updatedDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(
        data.mesocycle._id
      );

      // Microcycle 2 should still exist with completedDate set
      const updatedMc2 = updatedDocs.microcycles.find((mc) => mc._id === data.microcycles[1]._id);
      expect(updatedMc2).toBeDefined();
      expect(updatedMc2?.completedDate).toBeDefined();

      // Its sessionOrder should only contain the 3 completed session IDs
      const completedMc2SessionIds = mc2Complete.map((s) => s._id);
      expect(updatedMc2?.sessionOrder).toHaveLength(3);
      for (const id of updatedMc2?.sessionOrder ?? []) {
        expect(completedMc2SessionIds).toContain(id);
      }
    });
  });
});
