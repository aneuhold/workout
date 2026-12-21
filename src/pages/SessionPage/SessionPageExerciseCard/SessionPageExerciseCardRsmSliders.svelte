<!--
  @component

  RSM (Raw Stimulus Magnitude) slider section for an exercise card.
  Contains Mind-Muscle Connection, Pump (both immediate), and Disruption (deferred/late) sliders.
-->
<script lang="ts">
  import type { WorkoutSessionExercise } from '@aneuhold/core-ts-db-lib';
  import InfoPopover from '#components/InfoPopover/InfoPopover.svelte';
  import sharedTextConstants from '#util/sharedTextConstants.ts';
  import sessionPageService from '../SessionPage.service.svelte.ts';
  import SessionPageDeferredField from '../SessionPageDeferredField.svelte';
  import SessionPageSliderField from '../SessionPageSliderField.svelte';
  import { SessionPageMode, SessionPageSliderColorMode } from '../sessionPageTypes.ts';
  import { updateRsm } from './exerciseCardUtils.ts';

  let { sessionExercise }: { sessionExercise: WorkoutSessionExercise } = $props();
</script>

<div class="flex flex-col gap-3">
  <div class="flex items-center gap-2">
    <h3 class="text-sm font-medium">Raw Stimulus Magnitude</h3>
    <InfoPopover>
      RSM measures the amount of muscle growth stimulus from this exercise. It is the sum of
      mind-muscle connection, pump, and disruption (0-9). Higher RSM means more growth stimulus.
    </InfoPopover>
  </div>

  <SessionPageSliderField
    label="Mind-Muscle Connection"
    value={sessionExercise.rsm?.mindMuscleConnection ?? null}
    descriptions={sharedTextConstants.mindMuscleDescriptions}
    colorMode={SessionPageSliderColorMode.Positive}
    disabled={sessionPageService.immediateFieldState.disabled}
    highlight={sessionPageService.immediateFieldState.highlight}
    onValueChange={(v) => updateRsm(sessionExercise._id, 'mindMuscleConnection', v)}
  />

  <SessionPageSliderField
    label="Pump"
    value={sessionExercise.rsm?.pump ?? null}
    descriptions={sharedTextConstants.pumpDescriptions}
    colorMode={SessionPageSliderColorMode.Positive}
    disabled={sessionPageService.immediateFieldState.disabled}
    highlight={sessionPageService.immediateFieldState.highlight}
    onValueChange={(v) => updateRsm(sessionExercise._id, 'pump', v)}
  />

  {#if sessionPageService.mode === SessionPageMode.Active}
    <SessionPageDeferredField
      label="Disruption"
      reason="requires assessing soreness and recovery the following day"
    />
  {:else}
    <SessionPageSliderField
      label="Disruption"
      value={sessionExercise.rsm?.disruption ?? null}
      descriptions={sharedTextConstants.disruptionDescriptions}
      colorMode={SessionPageSliderColorMode.Positive}
      disabled={sessionPageService.lateFieldState.disabled}
      highlight={sessionPageService.lateFieldState.highlight}
      onValueChange={(v) => updateRsm(sessionExercise._id, 'disruption', v)}
    />
  {/if}
</div>
