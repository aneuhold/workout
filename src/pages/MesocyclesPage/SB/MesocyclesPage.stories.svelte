<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SBMesocyclesPageExample, {
    MesocyclesPageStoryMode
  } from './SBMesocyclesPageExample.svelte';

  const { Story } = defineMeta({
    title: 'Pages/MesocyclesPage',
    tags: ['!autodocs'],
    component: SBMesocyclesPageExample,
    parameters: {
      layout: 'fullscreen'
    },
    args: {
      storyMode: MesocyclesPageStoryMode.Default
    }
  });
</script>

<Story name="Default" />

<Story name="No Active Mesocycle" args={{ storyMode: MesocyclesPageStoryMode.NoActive }} />
