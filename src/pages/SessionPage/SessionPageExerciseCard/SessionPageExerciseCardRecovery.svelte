<!--
  @component

  Recovery section for an exercise card.
  Shows the Soreness slider (deferred in Active, interactive in Review/View when not locked).
-->
<script lang="ts">
  import type { WorkoutSessionExercise } from '@aneuhold/core-ts-db-lib';
  import sharedTextConstants from '#util/sharedTextConstants.ts';
  import sessionPageService from '../SessionPage.service.svelte.ts';
  import SessionPageDeferredField from '../SessionPageDeferredField.svelte';
  import SessionPageSliderField from '../SessionPageSliderField.svelte';
  import { SessionPageMode, SessionPageSliderColorMode } from '../sessionPageTypes.ts';
  import { updateSoreness } from './exerciseCardUtils.ts';

  let { sessionExercise }: { sessionExercise: WorkoutSessionExercise } = $props();
</script>

<div class="flex flex-col gap-3">
  <h3 class="text-sm font-medium">Recovery</h3>

  {#if sessionPageService.mode === SessionPageMode.Active}
    <SessionPageDeferredField
      label="Soreness"
      reason="DOMS typically appears 24–48 hours after training"
    />
  {:else}
    <SessionPageSliderField
      label="Soreness"
      value={sessionExercise.sorenessScore ?? null}
      descriptions={sharedTextConstants.sorenessDescriptions}
      colorMode={SessionPageSliderColorMode.Negative}
      disabled={sessionPageService.mode === SessionPageMode.Locked ||
        (sessionPageService.mode === SessionPageMode.View &&
          sessionPageService.sorenessLockedExerciseIds.has(sessionExercise.workoutExerciseId))}
      highlight={sessionPageService.mode === SessionPageMode.Review}
      onValueChange={(v) => updateSoreness(sessionExercise._id, v)}
    />
    {#if sessionPageService.mode === SessionPageMode.View && !sessionPageService.sorenessLockedExerciseIds.has(sessionExercise.workoutExerciseId)}
      <p class="text-xs text-muted-foreground">Adjustable until you perform this exercise again.</p>
    {/if}
  {/if}
</div>
