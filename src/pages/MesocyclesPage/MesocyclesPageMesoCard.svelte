<!--
  @component

  Card displaying a past or future mesocycle with title, cycle type badge,
  date range, and session count. Use `variant` to control the session subtitle.
-->
<script lang="ts">
  import type {
    WorkoutMesocycle,
    WorkoutMicrocycle,
    WorkoutSession
  } from '@aneuhold/core-ts-db-lib';
  import { IconCalendar, IconChevronRight } from '@tabler/icons-svelte';
  import stringFormatService from '#services/StringFormat.service.ts';
  import Badge from '#ui/Badge/Badge.svelte';
  import Card from '#ui/Card/Card.svelte';
  import { goto } from '$app/navigation';
  import { formatCycleType } from './mesocyclesPageUtils.ts';

  let {
    mesocycle,
    sortedMicrocycles,
    sessions,
    variant = 'past'
  }: {
    mesocycle: WorkoutMesocycle;
    /** Must be sorted by `startDate` ascending. */
    sortedMicrocycles: WorkoutMicrocycle[];
    sessions: WorkoutSession[];
    /** Controls the session subtitle format. */
    variant?: 'past' | 'future';
  } = $props();

  const title = $derived(mesocycle.title || 'Untitled Mesocycle');

  const dateRange = $derived.by(() => {
    if (sortedMicrocycles.length === 0) return '';
    const end = mesocycle.completedDate ?? sortedMicrocycles[sortedMicrocycles.length - 1].endDate;
    return stringFormatService.formatDateRange(sortedMicrocycles[0].startDate, end);
  });

  const completedCount = $derived(sessions.filter((s) => s.complete).length);
  const totalCount = $derived(sessions.length);
</script>

<Card
  size="sm"
  class="cursor-pointer"
  onclick={() => goto(`/mesocycle?mesocycleId=${mesocycle._id}`)}
>
  <div class="flex items-center gap-3 px-3 py-1">
    <div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
      <IconCalendar size={18} class="text-muted-foreground" />
    </div>

    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <span class="truncate text-sm font-medium">{title}</span>
        <Badge variant="outline" class="shrink-0">{formatCycleType(mesocycle.cycleType)}</Badge>
      </div>
      <div class="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{dateRange}</span>
        {#if dateRange && totalCount > 0}
          <span>·</span>
        {/if}
        {#if totalCount > 0}
          <span>
            {#if variant === 'future'}
              {stringFormatService.pluralize(totalCount, 'session')}
            {:else}
              {completedCount}/{stringFormatService.pluralize(totalCount, 'session')}
            {/if}
          </span>
        {/if}
      </div>
    </div>

    <IconChevronRight size={16} class="shrink-0 text-muted-foreground" />
  </div>
</Card>
