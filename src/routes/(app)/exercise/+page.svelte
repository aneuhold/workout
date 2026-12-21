<script lang="ts">
  import ExercisePage from '#pages/ExercisePage/ExercisePage.svelte';
  import { isUUID } from '#util/isUUID.ts';
  import { page } from '$app/state';
  import { exercisePageInfo } from './pageInfo.ts';

  let exerciseId = $derived.by(() => {
    const raw = page.url.searchParams.get('exerciseId');
    return isUUID(raw) ? raw : null;
  });
</script>

<svelte:head>
  <title>{exercisePageInfo.shortTitle}</title>
  <meta name="description" content={exercisePageInfo.description} />
</svelte:head>

<ExercisePage {exerciseId} isNew={false} />
