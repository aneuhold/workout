<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SBPlanComparisonDialogExample, {
    PlanComparisonStoryMode
  } from './SBPlanComparisonDialogExample.svelte';

  const { Story } = defineMeta({
    title: 'Components/PlanComparisonDialog',
    component: SBPlanComparisonDialogExample,
    args: {
      storyMode: PlanComparisonStoryMode.MicrocycleComplete
    }
  });
</script>

<Story
  name="Microcycle Complete"
  args={{ storyMode: PlanComparisonStoryMode.MicrocycleComplete }}
/>
<Story name="Mesocycle Start" args={{ storyMode: PlanComparisonStoryMode.MesocycleStart }} />
<Story name="Deload Microcycle" args={{ storyMode: PlanComparisonStoryMode.DeloadMicrocycle }} />
