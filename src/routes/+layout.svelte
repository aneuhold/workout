<!--
  @component

  Root layout. Persists across both `(app)` and `(marketing)` route groups,
  so it owns one-time concerns: global CSS, light/dark mode, view
  transitions, API output handler registration, app-state hydration, demo
  mode, and the document visibility listener.

  Group layouts handle their own UI: `(app)` gates chrome on `loginState`,
  `(marketing)` just renders. Hydration runs even on marketing pages so
  navigating from `/privacy` into the app finds an already-hydrated store.
-->
<script lang="ts">
  import '../globalStyles/global.css';
  import { ModeWatcher } from 'mode-watcher';
  import { onDestroy, onMount, type Snippet } from 'svelte';
  import { browser } from '$app/env';
  import { onNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import demoModeService from '$services/DemoModeService/DemoMode.service.svelte';
  import nativePlatformService from '$services/NativePlatform.service.svelte';
  import timerService from '$services/TimerService';
  import apiResponseHandlingOrder from '$services/WorkoutAPIService/apiResponseHandlingOrder';
  import WorkoutAPIService from '$services/WorkoutAPIService/WorkoutAPI.service';
  import WorkoutHydrationService from '$services/WorkoutHydration.service';
  import { currentUser } from '$stores/local/currentUser/currentUser';
  import { translations } from '$stores/local/translations';
  import { appIsVisible } from '$stores/session/appIsVisible';
  import { loginState } from '$stores/session/loginState';
  import { workoutDataReady } from '$stores/session/workoutDataReady';
  import LocalData from '$util/LocalData/LocalData';
  import SessionStorageBackend from '$util/LocalData/SessionStorageBackend';

  let { children }: { children?: Snippet } = $props();

  onNavigate((navigation) => {
    // Shallow routing (URL-only updates) doesn't change the page, so it skips the cross-fade
    if (navigation.shallow) return;
    const transition = document.startViewTransition?.bind(document);
    if (!transition) return;
    return new Promise((resolve) => {
      transition(async () => {
        resolve();
        await navigation.complete;
      });
    });
  });

  // Still need all the hydration logic at the top to make sure when navigating between marketing
  // pages and app routes, it doesn't break the app. This should be a no-op though and looks like
  // it still loads incredibly fast.
  onMount(async () => {
    WorkoutAPIService.setApiOutputHandlers(apiResponseHandlingOrder);
    const isDemoMode = page.url.searchParams.has('demo') || demoModeService.isEnabled;
    if (!isDemoMode) {
      await LocalData.init();
      const [, , , cacheIsComplete] = await Promise.all([
        translations.hydrate(),
        currentUser.hydrate(),
        WorkoutAPIService.hydrate(),
        WorkoutHydrationService.hydrateDocumentMaps()
      ]);
      // A complete cache lets the app show its data before the initial API response arrives.
      // Without one, that response marks the data ready instead.
      if (cacheIsComplete) {
        workoutDataReady.set(true);
      }
    } else {
      await LocalData.init(new SessionStorageBackend());
      await demoModeService.enter();
      workoutDataReady.set(true);
    }
    loginState.init();
    timerService.init();
    nativePlatformService.init();
  });

  const handleVisibilityChange = () => {
    appIsVisible.set(document.visibilityState === 'visible');
  };

  const handleOnline = () => {
    WorkoutAPIService.skipWaitsAndProcessRequestsNow();
  };

  if (browser) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
  }

  onDestroy(() => {
    if (browser) {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    }
  });
</script>

<ModeWatcher />

{@render children?.()}
