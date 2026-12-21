<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SBIconsGallery from './SBIconsGallery.svelte';

  const { Story } = defineMeta({
    title: 'UI Components/Icons',
    component: SBIconsGallery,
    tags: ['!autodocs']
  });
</script>

<Story name="Gallery" />
