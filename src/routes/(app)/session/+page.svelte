<script lang="ts">
  import SessionPage from '#pages/SessionPage/SessionPage.svelte';
  import { isUUID } from '#util/isUUID.ts';
  import { page } from '$app/state';
  import { sessionPageInfo } from './pageInfo.ts';

  let sessionId = $derived.by(() => {
    const raw = page.url.searchParams.get('sessionId');
    return isUUID(raw) ? raw : null;
  });
  let planning = $derived(page.url.searchParams.get('planningMode') === 'true');
</script>

<svelte:head>
  <title>{sessionPageInfo.shortTitle}</title>
  <meta name="description" content={sessionPageInfo.description} />
</svelte:head>

<SessionPage {sessionId} {planning} />
