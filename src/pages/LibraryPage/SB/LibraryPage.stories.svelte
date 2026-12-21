<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SBLibraryPageExample from './SBLibraryPageExample.svelte';

  const { Story } = defineMeta({
    title: 'Pages/LibraryPage',
    tags: ['!autodocs'],
    component: SBLibraryPageExample,
    parameters: {
      layout: 'fullscreen'
    },
    args: {
      populateDefaultData: true
    }
  });
</script>

<Story name="Default" />

<Story name="Empty Library" args={{ populateDefaultData: false }} />
