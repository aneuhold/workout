<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SbConfettiExample from './SBConfettiExample.svelte';

  const { Story } = defineMeta({
    title: 'Singletons/Confetti',
    component: SbConfettiExample
  });
</script>

<Story name="Default" args={{ numButtons: 1 }} />
<Story name="Multiple Confetti" args={{ numButtons: 55 }} />
