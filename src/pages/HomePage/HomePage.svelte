<!--
  @component

  Root component for the home page. Orchestrates data and renders dashboard sections.
-->
<script lang="ts">
  import { WorkoutMesocycleService } from '@aneuhold/core-ts-db-lib';
  import mesocycleMapService from '#services/documentMapServices/MesocycleMapService/MesocycleMap.service.svelte.ts';
  import microcycleMapService from '#services/documentMapServices/MicrocycleMapService/MicrocycleMap.service.svelte.ts';
  import sessionMapService from '#services/documentMapServices/SessionMapService/SessionMap.service.svelte.ts';
  import { PerfMark } from '#util/perfMarks.ts';
  import HomePageEmptyState from './HomePageEmptyState.svelte';
  import HomePageFreeFormSessions from './HomePageFreeFormSessions.svelte';
  import HomePageHeroCard from './HomePageHeroCard/index.ts';
  import HomePageMesocycleOverview from './HomePageMesocycleOverview.svelte';
  import HomePagePendingLogs from './HomePagePendingLogs.svelte';
  import HomePageQuickLinks from './HomePageQuickLinks.svelte';
  import HomePageRecentSessions from './HomePageRecentSessions.svelte';
  import { getPendingReviewSessions, getRecentCompletedSessions } from './homePageUtils.ts';
  import HomePageWeekSessions from './HomePageWeekSessions.svelte';

  const activeMesocycle = $derived(mesocycleMapService.categorizedMesocycles.active);

  const docs = $derived(
    activeMesocycle
      ? mesocycleMapService.getAssociatedDocsAndCTOsForMesocycle(activeMesocycle._id)
      : null
  );

  const microcycles = $derived(
    activeMesocycle
      ? microcycleMapService.getOrderedMicrocyclesForMesocycle(activeMesocycle._id)
      : []
  );

  const inProgressSession = $derived(mesocycleMapService.activeAndNextSessions.inProgressSession);
  const nextUpSession = $derived(mesocycleMapService.activeAndNextSessions.nextUpSession);

  const pendingLogs = $derived(docs ? getPendingReviewSessions(docs.sessions) : []);

  const currentMicrocycle = $derived(WorkoutMesocycleService.getCurrentMicrocycle(microcycles));

  const allRecentSessions = $derived(getRecentCompletedSessions(sessionMapService.allDocs));

  // Performance tracking
  let homeRenderedMarked = false;
  $effect(() => {
    if (!homeRenderedMarked && activeMesocycle && docs) {
      homeRenderedMarked = true;
      performance.mark(PerfMark.HomeRendered);
    }
  });
</script>

<div class="flex flex-col gap-4 p-4">
  {#if activeMesocycle && docs}
    <HomePageMesocycleOverview
      mesocycle={activeMesocycle}
      sortedMicrocycles={microcycles}
      sessions={docs.sessions}
    />
  {/if}
  <HomePageHeroCard
    {activeMesocycle}
    {microcycles}
    sessions={docs?.sessions ?? []}
    {inProgressSession}
    {nextUpSession}
    {pendingLogs}
  />
  {#if pendingLogs.length}
    <HomePagePendingLogs {pendingLogs} />
  {/if}
  {#if activeMesocycle && currentMicrocycle}
    <HomePageWeekSessions
      microcycle={currentMicrocycle}
      label={microcycleMapService.getMicrocycleLabel(
        activeMesocycle,
        microcycles.indexOf(currentMicrocycle),
        microcycles.length
      )}
      inProgressSessionId={inProgressSession?._id}
      nextUpSessionId={nextUpSession?._id}
    />
  {/if}
  {#if sessionMapService.freeFormSessions.inProgress.length > 0 || sessionMapService.freeFormSessions.planned.length > 0}
    <HomePageFreeFormSessions />
  {/if}
  {#if allRecentSessions.length}
    <HomePageRecentSessions recentSessions={allRecentSessions} />
  {/if}
  {#if activeMesocycle || sessionMapService.freeFormSessions.inProgress.length > 0}
    <HomePageQuickLinks />
  {:else}
    <HomePageEmptyState />
  {/if}
</div>
