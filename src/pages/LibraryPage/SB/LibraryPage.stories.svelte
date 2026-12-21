<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { createBoolArgTypes } from '#storybook/storybookUtil.ts';
  import SBLibraryPageExample from './SBLibraryPageExample.svelte';

  const { Story } = defineMeta({
    title: 'Pages/LibraryPage',
    tags: ['!autodocs'],
    component: SBLibraryPageExample,
    parameters: {
      layout: 'fullscreen'
    },
    argTypes: {
      ...createBoolArgTypes('populateDefaultData')
    },
    args: {
      populateDefaultData: true
    }
  });
</script>

<Story name="Default" />

<Story name="Empty Library" args={{ populateDefaultData: false }} />
