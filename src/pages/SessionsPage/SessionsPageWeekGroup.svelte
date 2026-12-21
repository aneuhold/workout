<!--
  @component

  Collapsible week group showing sessions for a single microcycle.
  Completed weeks default to collapsed; current and future weeks are expanded.
-->
<script lang="ts">
  import type {
    WorkoutMicrocycle,
    WorkoutSession,
    WorkoutSessionExercise,
    WorkoutSet
  } from '@aneuhold/core-ts-db-lib';
  import { IconChevronRight } from '@tabler/icons-svelte';
  import { slide } from 'svelte/transition';
  import SessionCard from '#components/SessionCard/SessionCard.svelte';
  import { SessionStatus } from '#components/SessionCard/sessionCardTypes.ts';
  import { getSessionStatus } from '#components/SessionCard/sessionCardUtils.ts';
  import StaggerItem from '#components/StaggerItem/StaggerItem.svelte';
  import microcycleMapService from '#services/documentMapServices/MicrocycleMapService/MicrocycleMap.service.svelte.ts';
  import sessionMapService from '#services/documentMapServices/SessionMapService/SessionMap.service.svelte.ts';
  import stringFormatService from '#services/StringFormat.service.ts';

  let {
    microcycle,
    label,
    isCurrent,
    inProgressSessionId,
    nextUpSessionId
  }: {
    microcycle: WorkoutMicrocycle;
    label: string;
    /** Whether this is the mesocycle's current microcycle. Only the current microcycle shows a next-up session. */
    isCurrent: boolean;
    inProgressSessionId: string | null;
    nextUpSessionId: string | null;
  } = $props();

  const sessions = $derived(microcycleMapService.getOrderedSessionsForMicrocycle(microcycle));

  const completedCount = $derived(sessions.filter((s) => s.complete).length);
  const allComplete = $derived(completedCount === sessions.length && sessions.length > 0);
  const hasReview = $derived(
    allComplete && sessions.some((s) => getStatus(s) === SessionStatus.Review)
  );

  let expanded = $derived(hasReview || isCurrent || (completedCount > 0 && !allComplete));

  const dateRange = $derived(
    stringFormatService.formatDateRange(microcycle.startDate, microcycle.endDate)
  );

  function getExercisesForSession(session: WorkoutSession): WorkoutSessionExercise[] {
    return sessionMapService.getOrderedSessionExercisesForSession(session);
  }

  function getSetsForSession(session: WorkoutSession): WorkoutSet[] {
    return sessionMapService.getOrderedSetsForSession(session);
  }

  function getStatus(session: WorkoutSession): SessionStatus {
    const exercises = getExercisesForSession(session);
    const sets = getSetsForSession(session);
    return getSessionStatus(
      session,
      sets,
      exercises,
      session._id === inProgressSessionId,
      isCurrent && session._id === nextUpSessionId
    );
  }
</script>

<div class="flex flex-col gap-2">
  <button class="flex items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
    <IconChevronRight
      size={16}
      class="shrink-0 text-muted-foreground transition-transform duration-200
        {expanded ? 'rotate-90' : ''}"
    />
    <div class="flex flex-1 items-center gap-2">
      <span class="text-sm font-medium">{label}</span>
      <span class="text-xs text-muted-foreground">{dateRange}</span>
    </div>
    {#if !expanded}
      <span class="text-xs text-muted-foreground">{completedCount}/{sessions.length}</span>
    {/if}
  </button>

  {#if expanded}
    <div transition:slide={{ duration: 200 }}>
      <div class="flex flex-col gap-2 pl-6">
        {#each sessions as session, i (session._id)}
          <StaggerItem index={i}>
            <SessionCard
              {session}
              status={getStatus(session)}
              sessionExercises={getExercisesForSession(session)}
              sets={getSetsForSession(session)}
            />
          </StaggerItem>
        {/each}
      </div>
    </div>
  {/if}
</div>
