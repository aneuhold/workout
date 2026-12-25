<!--
  @component

  Layout for the authenticated app. Owns TopBar/NavBar, the demo mode
  button, the confetti, and the singleton dialogs, and gates rendering on `loginState` and
  `workoutDataReady`, so the app UI only renders once its data is loaded. Hydration and
  app-init run in the root layout, which persists across route groups.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import AppMain from '#components/AppMain/AppMain.svelte';
  import DemoModeButton from '#components/DemoModeButton/DemoModeButton.svelte';
  import Login from '#components/Login/Login.svelte';
  import NavBar from '#components/NavBar/NavBar.svelte';
  import Confetti from '#components/singletons/Confetti/Confetti.svelte';
  import SingletonCalibrationFormDialog from '#components/singletons/dialogs/SingletonCalibrationFormDialog/SingletonCalibrationFormDialog.svelte';
  import SingletonDeleteDialog from '#components/singletons/dialogs/SingletonDeleteDialog/SingletonDeleteDialog.svelte';
  import SingletonDeloadDialog from '#components/singletons/dialogs/SingletonDeloadDialog/SingletonDeloadDialog.svelte';
  import SingletonEquipmentFormDialog from '#components/singletons/dialogs/SingletonEquipmentFormDialog/SingletonEquipmentFormDialog.svelte';
  import SingletonMoveSessionsDialog from '#components/singletons/dialogs/SingletonMoveSessionsDialog/SingletonMoveSessionsDialog.svelte';
  import SingletonMuscleGroupDefaultsDialog from '#components/singletons/dialogs/SingletonMuscleGroupDefaultsDialog/SingletonMuscleGroupDefaultsDialog.svelte';
  import SingletonMuscleGroupFormDialog from '#components/singletons/dialogs/SingletonMuscleGroupFormDialog/SingletonMuscleGroupFormDialog.svelte';
  import SingletonRescheduleMesocycleDialog from '#components/singletons/dialogs/SingletonRescheduleMesocycleDialog/SingletonRescheduleMesocycleDialog.svelte';
  import SingletonUpdateNotification from '#components/singletons/dialogs/SingletonUpdateNotification/SingletonUpdateNotification.svelte';
  import TopBar from '#components/TopBar/TopBar.svelte';
  import demoModeService from '#services/DemoModeService/DemoMode.service.svelte.ts';
  import { currentUser } from '#stores/local/currentUser/currentUser.ts';
  import { LoginState, loginState } from '#stores/session/loginState.ts';
  import { workoutDataReady } from '#stores/session/workoutDataReady.ts';
  import { page } from '$app/state';

  let { children }: { children?: Snippet } = $props();
</script>

<div class="app flex grow flex-col">
  {#if $loginState === LoginState.Initializing || ($loginState === LoginState.LoggedIn && !$workoutDataReady)}
    <div class="flex grow items-center justify-center">
      <p class="animate-pulse text-muted-foreground">Loading...</p>
    </div>
  {:else if $loginState === LoginState.ProcessingCredentials || $loginState === LoginState.LoggedOut}
    <Login />
  {:else}
    <TopBar username={$currentUser.username} currentPath={page.url.pathname} />
    <NavBar currentPath={page.url.pathname} />
    <AppMain currentPath={page.url.pathname}>
      {@render children?.()}
    </AppMain>
    <Confetti />
    <SingletonCalibrationFormDialog />
    <SingletonDeleteDialog />
    <SingletonDeloadDialog />
    <SingletonEquipmentFormDialog />
    <SingletonMoveSessionsDialog />
    <SingletonMuscleGroupDefaultsDialog />
    <SingletonMuscleGroupFormDialog />
    <SingletonRescheduleMesocycleDialog />
    <SingletonUpdateNotification />
    {#if demoModeService.isEnabled}
      <DemoModeButton />
    {/if}
  {/if}
</div>
