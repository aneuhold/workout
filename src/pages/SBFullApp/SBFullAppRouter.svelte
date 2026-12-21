<!--
  @component

  Maps the current route state path to the corresponding page component
  with the correct props. Used inside the Full App Storybook shell.

  When adding a new route to the app, add a matching branch here.

  This is nasty, but it seems like the cleanest approach at the moment to have full simulated data
  that can be swapped out incredibly easy. This helps testing quite a bit, and the instruction was
  added to copilot-instructions.md.
-->
<script lang="ts">
  import AnalyticsPage from '#pages/AnalyticsPage/AnalyticsPage.svelte';
  import ExercisePage from '#pages/ExercisePage/ExercisePage.svelte';
  import HomePage from '#pages/HomePage/HomePage.svelte';
  import LibraryPage from '#pages/LibraryPage/LibraryPage.svelte';
  import MesocyclePage from '#pages/MesocyclePage/MesocyclePage.svelte';
  import MesocyclesPage from '#pages/MesocyclesPage/MesocyclesPage.svelte';
  import PrivacyPolicyPage from '#pages/PrivacyPolicyPage/PrivacyPolicyPage.svelte';
  import SessionPage from '#pages/SessionPage/SessionPage.svelte';
  import SessionsPage from '#pages/SessionsPage/SessionsPage.svelte';
  import SettingsPage from '#pages/SettingsPage/SettingsPage.svelte';
  import TimerPage from '#pages/TimerPage/TimerPage.svelte';
  import { isUUID } from '#util/isUUID.ts';
  import navInfo from '#util/navInfo.ts';
  import routeState from './sbFullAppRouteState.svelte.ts';

  function uuidParam(name: string) {
    const raw = routeState.searchParams.get(name);
    return isUUID(raw) ? raw : null;
  }
</script>

{#if routeState.path === navInfo.mesocycleNew.url}
  <MesocyclePage mesocycleId={null} />
{:else if routeState.path === '/exercise/new'}
  <ExercisePage exerciseId={null} isNew={true} />
{:else if routeState.path === navInfo.home.url}
  <HomePage />
{:else if routeState.path === navInfo.sessions.url}
  <SessionsPage />
{:else if routeState.path === navInfo.session.url}
  <SessionPage
    sessionId={uuidParam('sessionId')}
    planning={routeState.searchParams.get('planningMode') === 'true'}
  />
{:else if routeState.path === navInfo.mesocycle.url}
  <MesocyclePage mesocycleId={uuidParam('mesocycleId')} />
{:else if routeState.path === navInfo.mesocycles.url}
  <MesocyclesPage />
{:else if routeState.path === navInfo.exercise.url}
  <ExercisePage exerciseId={uuidParam('exerciseId')} isNew={false} />
{:else if routeState.path === navInfo.library.url}
  <LibraryPage initialTab={routeState.searchParams.get('tab')} />
{:else if routeState.path === navInfo.settings.url}
  <SettingsPage />
{:else if routeState.path === navInfo.timer.url}
  <TimerPage />
{:else if routeState.path === navInfo.analytics.url}
  <AnalyticsPage />
{:else if routeState.path === navInfo.privacy.url}
  <PrivacyPolicyPage />
{:else}
  <p class="p-8 text-muted-foreground">Unknown route: {routeState.path}</p>
{/if}
