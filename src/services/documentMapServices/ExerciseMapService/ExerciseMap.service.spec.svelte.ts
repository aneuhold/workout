import {
  DocumentService,
  ExerciseRepRange,
  WorkoutExerciseCalibrationSchema,
  WorkoutExerciseCalibrationService,
  WorkoutExerciseSchema,
  type WorkoutSessionExercise,
  type WorkoutSet,
  WorkoutSetSchema
} from '@aneuhold/core-ts-db-lib';
import type { UUID } from 'crypto';
import { SvelteMap } from 'svelte/reactivity';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import mockBackendService from '#services/MockBackendService/MockBackend.service.ts';
import MockDataService from '#services/MockDataService/MockData.service.ts';
import { getCTOsForCalibrationIds } from '#util/exerciseCTOUtils.ts';
import LocalData from '#util/LocalData/LocalData.ts';
import SessionStorageBackend from '#util/LocalData/SessionStorageBackend.ts';
import MockUsers from '#util/MockUsers.ts';
import exerciseCalibrationMapServiceMock from '../ExerciseCalibrationMapService/ExerciseCalibrationMap.service.mock.ts';
import mesocycleMapServiceMock from '../MesocycleMapService/MesocycleMap.service.mock.ts';
import exerciseMapServiceMock from './ExerciseMap.service.mock.ts';
import exerciseMapService from './ExerciseMap.service.svelte.ts';

describe('exerciseMapService CTO update methods', () => {
  beforeEach(() => {
    mockBackendService.setupGlobalMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('updateCTOBestCalibration', () => {
    it('should create a CTO when none exists', () => {
      const baseData = MockDataService.setupBaseData();
      // Clear CTOs so none exist
      exerciseMapService.setExerciseCTOs([]);

      const exercise = baseData.exercises[0];
      const calibration = baseData.calibrations.find((c) => c.workoutExerciseId === exercise._id);
      expect(calibration).toBeDefined();
      if (!calibration) return;

      expect(exerciseMapService.getCTO(exercise._id)).toBeUndefined();

      exerciseMapService.updateCTOBestCalibration(calibration);

      const cto = exerciseMapService.getCTO(exercise._id);
      expect(cto).toBeDefined();
      expect(cto?.bestCalibration?._id).toBe(calibration._id);
      expect(cto?.bestSet).toBeNull();
      expect(cto?.lastSessionExercise).toBeNull();
      expect(cto?.lastSessionSets).toEqual([]);
      expect(cto?.lastAccumulationSessionExercise).toBeNull();
      expect(cto?.lastAccumulationSessionSets).toEqual([]);
    });

    it('should replace bestCalibration when new cal has higher 1RM', () => {
      const baseData = MockDataService.setupBaseData();

      const exercise = baseData.exercises[0];
      const existingCTO = exerciseMapService.getCTO(exercise._id);
      expect(existingCTO?.bestCalibration).toBeDefined();
      if (!existingCTO?.bestCalibration) return;

      const existing1RM = WorkoutExerciseCalibrationService.get1RM(existingCTO.bestCalibration);

      // Create a calibration with higher 1RM
      const higherCalibration = WorkoutExerciseCalibrationSchema.parse({
        userId: MockUsers.currentUserCto._id,
        workoutExerciseId: exercise._id,
        weight: existingCTO.bestCalibration.weight + 50,
        reps: existingCTO.bestCalibration.reps,
        dateRecorded: new Date()
      });
      const higher1RM = WorkoutExerciseCalibrationService.get1RM(higherCalibration);
      expect(higher1RM).toBeGreaterThan(existing1RM);

      exerciseMapService.updateCTOBestCalibration(higherCalibration);

      const updatedCTO = exerciseMapService.getCTO(exercise._id);
      expect(updatedCTO?.bestCalibration?._id).toBe(higherCalibration._id);
    });

    it('should keep existing when new cal has lower 1RM', () => {
      const baseData = MockDataService.setupBaseData();

      const exercise = baseData.exercises[0];
      const existingCTO = exerciseMapService.getCTO(exercise._id);
      expect(existingCTO?.bestCalibration).toBeDefined();
      if (!existingCTO?.bestCalibration) return;
      const originalCalId = existingCTO.bestCalibration._id;

      // Create a calibration with lower 1RM
      const lowerCalibration = WorkoutExerciseCalibrationSchema.parse({
        userId: MockUsers.currentUserCto._id,
        workoutExerciseId: exercise._id,
        weight: 5,
        reps: 1,
        dateRecorded: new Date()
      });

      exerciseMapService.updateCTOBestCalibration(lowerCalibration);

      const updatedCTO = exerciseMapService.getCTO(exercise._id);
      expect(updatedCTO?.bestCalibration?._id).toBe(originalCalId);
    });
  });

  describe('createNewExercise', () => {
    it('should seed a CTO with null best fields for a brand-new exercise', () => {
      const baseData = MockDataService.setupBaseData();
      const equipmentType = baseData.equipmentTypes[0];

      const newExercise = WorkoutExerciseSchema.parse({
        userId: MockUsers.currentUserCto._id,
        exerciseName: 'Totally New Exercise',
        workoutEquipmentTypeId: equipmentType._id,
        repRange: ExerciseRepRange.Medium,
        primaryMuscleGroups: [],
        secondaryMuscleGroups: [],
        initialFatigueGuess: {}
      });

      expect(exerciseMapService.getCTO(newExercise._id)).toBeUndefined();

      exerciseMapService.createNewExercise(newExercise);

      const cto = exerciseMapService.getCTO(newExercise._id);
      expect(cto).toBeDefined();
      expect(cto?._id).toBe(newExercise._id);
      expect(cto?.equipmentType._id).toBe(equipmentType._id);
      expect(cto?.bestCalibration).toBeNull();
      expect(cto?.bestSet).toBeNull();
      expect(cto?.lastSessionExercise).toBeNull();
      expect(cto?.lastSessionSets).toEqual([]);
      expect(cto?.lastAccumulationSessionExercise).toBeNull();
      expect(cto?.lastAccumulationSessionSets).toEqual([]);
      expect(exerciseMapService.getDoc(newExercise._id)).toBeDefined();
    });

    it('should allow updateCTOBestSet to take effect on the seeded CTO', () => {
      const baseData = MockDataService.setupBaseData();
      const equipmentType = baseData.equipmentTypes[0];

      const newExercise = WorkoutExerciseSchema.parse({
        userId: MockUsers.currentUserCto._id,
        exerciseName: 'First-Time Exercise',
        workoutEquipmentTypeId: equipmentType._id,
        repRange: ExerciseRepRange.Heavy,
        primaryMuscleGroups: [],
        secondaryMuscleGroups: [],
        initialFatigueGuess: {}
      });

      exerciseMapService.createNewExercise(newExercise);

      const loggedSet = WorkoutSetSchema.parse({
        userId: MockUsers.currentUserCto._id,
        workoutExerciseId: newExercise._id,
        workoutSessionExerciseId: DocumentService.generateID(),
        workoutSessionId: DocumentService.generateID(),
        actualWeight: 225,
        actualReps: 5
      });

      exerciseMapService.updateCTOBestSet(loggedSet);

      expect(exerciseMapService.getCTO(newExercise._id)?.bestSet?._id).toBe(loggedSet._id);
    });
  });

  describe('updateCTOBestSet', () => {
    it('should replace bestSet when higher 1RM', () => {
      const baseData = MockDataService.setupBaseData();

      const exercise = baseData.exercises[0];
      const cto = exerciseMapService.getCTO(exercise._id);
      expect(cto).toBeDefined();

      const newSet = WorkoutSetSchema.parse({
        userId: MockUsers.currentUserCto._id,
        workoutExerciseId: exercise._id,
        workoutSessionExerciseId: DocumentService.generateID(),
        workoutSessionId: DocumentService.generateID(),
        setIndex: 0,
        plannedReps: 5,
        plannedWeight: 300,
        actualReps: 5,
        actualWeight: 300
      });

      exerciseMapService.updateCTOBestSet(newSet);

      const updatedCTO = exerciseMapService.getCTO(exercise._id);
      expect(updatedCTO?.bestSet?._id).toBe(newSet._id);
    });

    it('should skip when no CTO exists', () => {
      MockDataService.setupBaseData();
      exerciseMapService.setExerciseCTOs([]);

      const fakeSet = WorkoutSetSchema.parse({
        userId: MockUsers.currentUserCto._id,
        workoutExerciseId: DocumentService.generateID(),
        workoutSessionExerciseId: DocumentService.generateID(),
        workoutSessionId: DocumentService.generateID(),
        setIndex: 0,
        plannedReps: 5,
        plannedWeight: 100,
        actualReps: 5,
        actualWeight: 100
      });

      // Should not throw
      exerciseMapService.updateCTOBestSet(fakeSet);
    });
  });

  describe('updateCTOsForCompletedSession', () => {
    it('should update lastSessionExercise and lastSessionSets', () => {
      const baseData = MockDataService.setupBaseData();
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount: 5,
        sessionsPerMicrocycle: 5
      });

      // Re-setup CTOs with session data
      exerciseMapServiceMock.setDefaultExerciseCTOs(
        baseData.calibrations,
        baseData.exercises,
        baseData.equipmentTypes
      );

      const completedSession = data.sessions.find((s) => s.complete);
      expect(completedSession).toBeDefined();
      if (!completedSession) return;

      const sessionExercises = data.sessionExercises.filter(
        (se) => se.workoutSessionId === completedSession._id
      );
      const sets = data.sets.filter((s) => s.workoutSessionId === completedSession._id);

      // Clear lastSessionExercise on CTOs to test the update
      for (const cto of exerciseMapService.exerciseCTOs) {
        cto.lastSessionExercise = null;
        cto.lastSessionSets = [];
      }

      exerciseMapService.updateCTOsForCompletedSession(sessionExercises, sets);

      // Every session exercise should have its CTO updated
      const uniqueExerciseIds = new Set(sessionExercises.map((se) => se.workoutExerciseId));
      let updatedCount = 0;
      for (const se of sessionExercises) {
        const cto = exerciseMapService.getCTO(se.workoutExerciseId);
        if (cto?.lastSessionExercise?._id === se._id) {
          updatedCount++;
          // Verify lastSessionSets contains all sets from setOrder
          if (se.setOrder.length > 0) {
            expect(cto.lastSessionSets.length).toBe(se.setOrder.length);
            const expectedFirstSet = sets.find((s) => s._id === se.setOrder[0]);
            if (expectedFirstSet) {
              expect(cto.lastSessionSets[0]?._id).toBe(expectedFirstSet._id);
            }
          }
        }
      }
      expect(updatedCount).toBe(uniqueExerciseIds.size);
    });

    it('should preserve lastAccumulationSessionExercise but update lastSessionExercise for deload exercises', () => {
      const baseData = MockDataService.setupBaseData();
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount: 5,
        sessionsPerMicrocycle: 5
      });

      // Re-setup CTOs with session data
      exerciseMapServiceMock.setDefaultExerciseCTOs(
        baseData.calibrations,
        baseData.exercises,
        baseData.equipmentTypes
      );

      // Pick a completed session and record CTO values before the deload update
      const completedSession = data.sessions.find((s) => s.complete);
      expect(completedSession).toBeDefined();
      if (!completedSession) return;

      const sessionExercises = data.sessionExercises.filter(
        (se) => se.workoutSessionId === completedSession._id
      );
      const sessionSets = data.sets.filter((s) => s.workoutSessionId === completedSession._id);

      // Run a normal update first to populate both lastSession* and lastAccumulationSession*
      exerciseMapService.updateCTOsForCompletedSession(sessionExercises, sessionSets);

      // Snapshot the accumulation variant so we can assert it's preserved
      const accumulationBefore = new SvelteMap<
        string,
        { lastSE: WorkoutSessionExercise | null; lastSets: WorkoutSet[] }
      >();
      for (const se of sessionExercises) {
        const cto = exerciseMapService.getCTO(se.workoutExerciseId);
        accumulationBefore.set(se.workoutExerciseId, {
          lastSE: cto?.lastAccumulationSessionExercise ?? null,
          lastSets: cto?.lastAccumulationSessionSets ?? []
        });
      }

      // Create deload versions: null plannedRir on all sets, newer createdDate
      const deloadSessionExercises: WorkoutSessionExercise[] = sessionExercises.map((se) => ({
        ...se,
        _id: DocumentService.generateID(),
        createdDate: new Date(Date.now() + 100_000)
      }));
      const deloadSets: WorkoutSet[] = [];
      for (const dse of deloadSessionExercises) {
        const originalSE = sessionExercises.find(
          (se) => se.workoutExerciseId === dse.workoutExerciseId
        );
        if (!originalSE) continue;
        const originalSets = sessionSets.filter(
          (s) => s.workoutSessionExerciseId === originalSE._id
        );
        const newSetIds: UUID[] = [];
        for (const os of originalSets) {
          const deloadSet = WorkoutSetSchema.parse({
            ...os,
            _id: DocumentService.generateID(),
            workoutSessionExerciseId: dse._id,
            plannedRir: null,
            plannedReps: Math.floor((os.plannedReps ?? 8) / 2)
          });
          deloadSets.push(deloadSet);
          newSetIds.push(deloadSet._id);
        }
        dse.setOrder = newSetIds;
      }

      exerciseMapService.updateCTOsForCompletedSession(deloadSessionExercises, deloadSets);

      for (const se of sessionExercises) {
        const cto = exerciseMapService.getCTO(se.workoutExerciseId);
        const accumBefore = accumulationBefore.get(se.workoutExerciseId);

        // Accumulation variant should be unchanged — still the older non-deload session
        expect(cto?.lastAccumulationSessionExercise?._id).toBe(accumBefore?.lastSE?._id);
        const accumIds = cto?.lastAccumulationSessionSets.map((s) => s._id) ?? [];
        const accumBeforeIds = accumBefore?.lastSets.map((s) => s._id) ?? [];
        expect(accumIds).toEqual(accumBeforeIds);

        // True-latest variant should now point at the newer deload session exercise
        const matchingDeloadSE = deloadSessionExercises.find(
          (dse) => dse.workoutExerciseId === se.workoutExerciseId
        );
        expect(matchingDeloadSE).toBeDefined();
        if (!matchingDeloadSE) continue;
        expect(cto?.lastSessionExercise?._id).toBe(matchingDeloadSE._id);
        const latestIds = cto?.lastSessionSets.map((s) => s._id) ?? [];
        expect(latestIds).toEqual(matchingDeloadSE.setOrder);
      }
    });

    it('should update bestSet from session sets', () => {
      const baseData = MockDataService.setupBaseData();
      const data = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        completedSessionCount: 5,
        sessionsPerMicrocycle: 5
      });

      // Re-setup CTOs with session data
      exerciseMapServiceMock.setDefaultExerciseCTOs(
        baseData.calibrations,
        baseData.exercises,
        baseData.equipmentTypes
      );

      // Clear bestSet on all CTOs
      for (const cto of exerciseMapService.exerciseCTOs) {
        cto.bestSet = null;
      }

      const completedSession = data.sessions.find((s) => s.complete);
      expect(completedSession).toBeDefined();
      if (!completedSession) return;

      const sessionExercises = data.sessionExercises.filter(
        (se) => se.workoutSessionId === completedSession._id
      );
      const sets = data.sets.filter((s) => s.workoutSessionId === completedSession._id);

      exerciseMapService.updateCTOsForCompletedSession(sessionExercises, sets);

      // At least one CTO should now have a bestSet
      const ctosWithBestSet = exerciseMapService.exerciseCTOs.filter((cto) => cto.bestSet != null);
      expect(ctosWithBestSet.length).toBeGreaterThan(0);
    });
  });

  describe('removeCTO', () => {
    it('should remove CTO from map', () => {
      const baseData = MockDataService.setupBaseData();

      const exercise = baseData.exercises[0];
      expect(exerciseMapService.getCTO(exercise._id)).toBeDefined();

      exerciseMapService.removeCTO(exercise._id);

      expect(exerciseMapService.getCTO(exercise._id)).toBeUndefined();
    });
  });

  describe('hydrate', () => {
    beforeEach(async () => {
      await LocalData.init(new SessionStorageBackend());
    });

    it('should restore the exercise CTOs that were set before', async () => {
      MockDataService.setupBaseData();
      const ctoIds = exerciseMapService.exerciseCTOs.map((cto) => cto._id);
      const cachedCTOMap = await LocalData.getDocumentMap(LocalData.storedKeyNames.exerciseCTOMap);
      exerciseMapService.setExerciseCTOs([]);
      await LocalData.setDocumentMap(
        LocalData.storedKeyNames.exerciseCTOMap,
        cachedCTOMap ?? { map: {} }
      );

      await exerciseMapService.hydrate();

      expect(ctoIds.length).toBeGreaterThan(0);
      expect(exerciseMapService.exerciseCTOs.map((cto) => cto._id)).toEqual(ctoIds);
    });

    it('should report the cache complete only when the exercise map and CTO map are cached', async () => {
      await LocalData.clearWorkoutDocuments();
      await LocalData.setDocumentMap(LocalData.storedKeyNames.exerciseMap, { map: {} });

      expect(await exerciseMapService.hydrate()).toBe(false);

      await LocalData.setDocumentMap(LocalData.storedKeyNames.exerciseCTOMap, { map: {} });

      expect(await exerciseMapService.hydrate()).toBe(true);
    });
  });

  describe('getCTOsForCalibrationIds utility', () => {
    it('should return CTOs for given calibration IDs after move to utility', () => {
      const baseData = MockDataService.setupBaseData();
      const calibrationIds = baseData.calibrations.map((c) => c._id);

      const ctos = getCTOsForCalibrationIds(calibrationIds);

      expect(ctos.length).toBeGreaterThan(0);
      // Each CTO should correspond to an exercise that has a calibration
      const exerciseIds = new Set(baseData.calibrations.map((c) => c.workoutExerciseId));
      for (const cto of ctos) {
        expect(exerciseIds.has(cto._id)).toBe(true);
      }
    });

    it('should deduplicate CTOs for same exercise', () => {
      const baseData = MockDataService.setupBaseData();

      // Add a second calibration for the same exercise
      const exercise = baseData.exercises[0];
      const extraCal = exerciseCalibrationMapServiceMock.addCalibration({
        workoutExerciseId: exercise._id,
        weight: 100,
        reps: 10
      });

      const existingCal = baseData.calibrations.find((c) => c.workoutExerciseId === exercise._id);
      expect(existingCal).toBeDefined();
      if (!existingCal) return;

      const ctos = getCTOsForCalibrationIds([existingCal._id, extraCal._id]);

      // Should return only one CTO for the exercise
      const matchingCTOs = ctos.filter((cto) => cto._id === exercise._id);
      expect(matchingCTOs).toHaveLength(1);
    });
  });
});
