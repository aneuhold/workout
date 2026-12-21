<script lang="ts">
  import type {
    WorkoutExercise,
    WorkoutMesocycle,
    WorkoutMicrocycle,
    WorkoutSession,
    WorkoutSessionExercise,
    WorkoutSet
  } from '@aneuhold/core-ts-db-lib';
  import { untrack } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import mesocycleMapServiceMock from '#services/documentMapServices/MesocycleMapService/MesocycleMap.service.mock.ts';
  import { type MockGeneratedMesocycleData } from '#services/documentMapServices/MesocycleMapService/MesocycleMap.service.mock.types.ts';
  import MockDataService from '#services/MockDataService/MockData.service.ts';
  import WorkoutMesocycleCalendar from './WorkoutMesocycleCalendar.svelte';

  let {
    microcycleCount = 4,
    microcycleLengthDays = 7,
    restDays = '0,6',
    startDate = '2026-04-01',
    completedSessionCount = 0,
    plannedSessionCountPerMicrocycle = 5,
    hasRecoveryExercises = false
  }: {
    microcycleCount?: number;
    microcycleLengthDays?: number;
    restDays?: string;
    startDate?: string;
    completedSessionCount?: number;
    plannedSessionCountPerMicrocycle?: number;
    hasRecoveryExercises?: boolean;
  } = $props();

  let mesocycle = $state<WorkoutMesocycle | null>(null);
  let microcycles = $state<WorkoutMicrocycle[]>([]);
  let sessions = $state<WorkoutSession[]>([]);
  let sessionExercises = $state<WorkoutSessionExercise[]>([]);
  let sets = $state<WorkoutSet[]>([]);
  let exercises = $state<WorkoutExercise[]>([]);

  $effect(() => {
    // Track all props so effect re-runs when they change
    const _mcCount = microcycleCount;
    const _mcLength = microcycleLengthDays;
    const _restDays = restDays;
    const _startDate = startDate;
    const _completedCount = completedSessionCount;
    const _plannedSessionCount = plannedSessionCountPerMicrocycle;
    const _hasRecovery = hasRecoveryExercises;

    untrack(() => {
      MockDataService.resetAll();

      const baseData = MockDataService.setupBaseData();

      // Parse rest days from comma-separated string
      const parsedRestDays = _restDays
        .split(',')
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !isNaN(n));

      const parsedStart = new Date(_startDate);

      let generated: MockGeneratedMesocycleData;
      generated = mesocycleMapServiceMock.generateFullMesocycle(baseData, {
        microcycleCount: _mcCount,
        microcycleLengthInDays: _mcLength,
        restDays: parsedRestDays,
        sessionsPerMicrocycle: _plannedSessionCount > 0 ? _plannedSessionCount : 1,
        startDate: parsedStart,
        completedSessionCount: _completedCount
      });

      // Flag one recovery exercise per session for microcycle 2+
      if (_hasRecovery) {
        const firstCycleId = generated.microcycles[0]._id;
        const laterSessionIds = new Set(
          generated.sessions.filter((s) => s.workoutMicrocycleId !== firstCycleId).map((s) => s._id)
        );
        const flaggedSessions = new SvelteSet<string>();
        for (const se of generated.sessionExercises) {
          if (!laterSessionIds.has(se.workoutSessionId)) continue;
          if (flaggedSessions.has(se.workoutSessionId)) continue;
          se.isRecoveryExercise = true;
          flaggedSessions.add(se.workoutSessionId);
        }
      }

      // Set component state
      mesocycle = generated.mesocycle;
      microcycles = generated.microcycles;
      sessions = generated.sessions;
      sessionExercises = generated.sessionExercises;
      sets = generated.sets;
      exercises = baseData.exercises;
    });

    return () => {
      untrack(() => {
        MockDataService.resetAll();
      });
    };
  });
</script>

{#if mesocycle}
  <WorkoutMesocycleCalendar
    {mesocycle}
    {microcycles}
    {sessions}
    {sessionExercises}
    {sets}
    {exercises}
  />
{/if}
