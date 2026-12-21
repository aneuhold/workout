import type {
  WorkoutExerciseCTO,
  WorkoutMesocycle,
  WorkoutMicrocycle,
  WorkoutMuscleGroupVolumeCTO
} from '@aneuhold/core-ts-db-lib';
import { WorkoutMesocycleSchema, WorkoutMesocycleService } from '@aneuhold/core-ts-db-lib';
import { DateService } from '@aneuhold/core-ts-lib';
import type { UUID } from 'crypto';
import mesocycleMapService from '#services/documentMapServices/MesocycleMapService/MesocycleMap.service.svelte.ts';
import type { MesocycleChildDocs } from '#services/documentMapServices/MesocycleMapService/types.ts';
import microcycleMapService from '#services/documentMapServices/MicrocycleMapService/MicrocycleMap.service.svelte.ts';
import muscleGroupMapService from '#services/documentMapServices/MuscleGroupMapService/MuscleGroupMap.service.svelte.ts';
import userConfigService from '#services/UserConfigService/UserConfig.service.svelte.ts';
import WorkoutAPIService from '#services/WorkoutAPIService/WorkoutAPI.service.ts';
import { getCTOsForCalibrationIds } from '#util/exerciseCTOUtils.ts';

export enum MesocyclePageMode {
  New = 'new',
  Edit = 'edit',
  Static = 'static'
}

/**
 * Returns the start date of the earliest microcycle, or today if none exist.
 *
 * @param microcycles Microcycles to search through
 */
export function getEarliestStartDate(microcycles: WorkoutMicrocycle[]): Date {
  if (microcycles.length === 0) return new Date();
  const sorted = [...microcycles].sort((a, b) =>
    microcycleMapService.compareMicrocyclesByStartDate(a, b)
  );
  return new Date(sorted[0].startDate);
}

/**
 * Generates a fresh set of child documents (microcycles, sessions, etc.) for
 * a mesocycle using the core library. Passes empty arrays for existing docs so
 * the result is a complete fresh generation.
 *
 * @param mesocycle Parsed mesocycle document (may be a preview or persisted doc)
 * @param exerciseCTOs Pre-filtered exercise CTOs for this mesocycle's exercises
 * @param volumeCTOs Volume CTOs for the muscle groups trained in this mesocycle
 * @param startDate Desired start date for the first microcycle
 */
export function generateMesocycleChildren(
  mesocycle: WorkoutMesocycle,
  exerciseCTOs: WorkoutExerciseCTO[],
  volumeCTOs: WorkoutMuscleGroupVolumeCTO[],
  startDate: Date
): MesocycleChildDocs | null {
  try {
    const result = WorkoutMesocycleService.generateOrUpdateMesocycle(
      mesocycle,
      userConfigService.config.mesocyclePlanningSettings,
      exerciseCTOs,
      volumeCTOs,
      [],
      [],
      [],
      [],
      startDate
    );
    return {
      microcycles: result.microcycles?.create ?? [],
      sessions: result.sessions?.create ?? [],
      sessionExercises: result.sessionExercises?.create ?? [],
      sets: result.sets?.create ?? []
    };
  } catch {
    return null;
  }
}

/**
 * Creates a new mesocycle document and persists it along with its generated
 * child documents in a single batched API call.
 *
 * @param mesocycleInput Raw object to parse via WorkoutMesocycleSchema (from
 *   `buildMesocycleInput` in the component, with title added)
 * @param startDate Desired start date for the first microcycle
 */
export function persistNewMesocycle(
  mesocycleInput: Record<string, unknown>,
  startDate: Date
): void {
  const mesocycleDoc = WorkoutMesocycleSchema.parse(mesocycleInput);
  const exerciseCTOs = getCTOsForCalibrationIds(mesocycleDoc.calibratedExercises);

  const children = generateMesocycleChildren(
    mesocycleDoc,
    exerciseCTOs,
    muscleGroupMapService.allVolumeCTOs,
    startDate
  );
  if (!children) return;

  const apiOptions = mesocycleMapService.prepareDocsForSave({ insert: [mesocycleDoc] });
  mesocycleMapService.batchChildDocSaves(apiOptions, { insert: children });
  WorkoutAPIService.queryApi(apiOptions);
}

/**
 * Updates an existing mesocycle's configuration and regenerates all child
 * documents, replacing existing ones via a single batched API call.
 *
 * @param mesocycle The existing mesocycle document (will be mutated in place)
 * @param updates Partial mesocycle fields to apply via Object.assign
 * @param startDate Desired start date for the first microcycle
 */
export function persistMesocycleEdits(
  mesocycle: WorkoutMesocycle,
  updates: Partial<WorkoutMesocycle>,
  startDate: Date
): void {
  const existingDocs = mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(mesocycle._id);
  Object.assign(mesocycle, updates);

  const exerciseCTOs = getCTOsForCalibrationIds(mesocycle.calibratedExercises);
  const children = generateMesocycleChildren(
    mesocycle,
    exerciseCTOs,
    muscleGroupMapService.allVolumeCTOs,
    startDate
  );
  if (!children) return;

  const apiOptions = mesocycleMapService.prepareDocsForSave({ update: [mesocycle] });
  mesocycleMapService.batchChildDocSaves(apiOptions, { insert: children, delete: existingDocs });
  WorkoutAPIService.queryApi(apiOptions);
}

/**
 * Calculates the default start date for a new mesocycle. Returns the later
 * of the projected end date of the last non-completed mesocycle and today.
 *
 * @param existingMesocycles All existing mesocycles
 * @param getMicrocycles Function that returns ordered microcycles for a mesocycle ID
 */
export function getDefaultNewMesocycleStartDate(
  existingMesocycles: WorkoutMesocycle[],
  getMicrocycles: (mesocycleId: UUID) => WorkoutMicrocycle[]
): Date {
  const mesocycleToMicrocyclesMap = new Map<UUID, WorkoutMicrocycle[]>();
  for (const m of existingMesocycles) {
    mesocycleToMicrocyclesMap.set(m._id, getMicrocycles(m._id));
  }
  return WorkoutMesocycleService.getEarliestAllowedStartDate(
    existingMesocycles,
    mesocycleToMicrocyclesMap
  );
}

/**
 * Computes the total duration of a mesocycle in calendar days. Uses the
 * actual microcycle date range when microcycles are available, falling back
 * to the planned config otherwise.
 *
 * @param mesocycle The mesocycle document
 * @param microcycles Ordered microcycles for the mesocycle
 */
export function getMesocycleDurationDays(
  mesocycle: WorkoutMesocycle,
  microcycles: WorkoutMicrocycle[]
): number {
  if (microcycles.length > 0) {
    const firstMicro = microcycles[0];
    const lastMicro = microcycles[microcycles.length - 1];
    return DateService.getCalendarDaysBetween(firstMicro.startDate, lastMicro.endDate);
  }
  return (mesocycle.plannedMicrocycleCount ?? 0) * mesocycle.plannedMicrocycleLengthInDays;
}

/**
 * Returns a date matcher function that disables dates which would cause the
 * rescheduled mesocycle to overlap with any other mesocycle (including
 * completed ones).
 *
 * @param mesocycleId The ID of the mesocycle being rescheduled (skipped in overlap check)
 * @param durationDays The duration of the mesocycle in calendar days
 * @param allMesocycles All mesocycles to check against
 * @param getMicrocyclesForMesocycle Function that returns ordered microcycles for a mesocycle ID
 */
export function getRescheduleDisabledDateMatcher(
  mesocycleId: UUID,
  durationDays: number,
  allMesocycles: WorkoutMesocycle[],
  getMicrocyclesForMesocycle: (id: UUID) => WorkoutMicrocycle[]
): (date: Date) => boolean {
  return (date: Date): boolean => {
    const candidateEnd = DateService.addDays(date, durationDays);
    for (const m of allMesocycles) {
      if (m._id === mesocycleId) continue;
      if (m.completedDate != null) continue;
      const microcycles = getMicrocyclesForMesocycle(m._id);
      const mStart = WorkoutMesocycleService.getProjectedStartDate(m, microcycles);
      const mEnd = WorkoutMesocycleService.getProjectedEndDate(m, microcycles);
      if (!mStart || !mEnd) continue;
      if (date.getTime() < mEnd.getTime() && candidateEnd.getTime() > mStart.getTime()) {
        return true;
      }
    }
    return false;
  };
}
