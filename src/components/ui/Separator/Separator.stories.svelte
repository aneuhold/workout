<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import { createInvisibleArgTypes } from '#storybook/storybookUtil.ts';
  import SBSeparatorExample, { SBSeparatorExampleDemoType } from './SBSeparatorExample.svelte';

  const { Story } = defineMeta({
    title: 'UI Components/Separator',
    component: SBSeparatorExample,
    argTypes: {
      ...createInvisibleArgTypes('ref')
    },
    args: {
      orientation: 'horizontal',
      demo: SBSeparatorExampleDemoType.Sections
    }
  });
</script>

<!-- Horizontal Separator -->
<Story
  name="Horizontal"
  args={{ orientation: 'horizontal', demo: SBSeparatorExampleDemoType.Sections }}
/>

<!-- Vertical Separator -->
<Story
  name="Vertical"
  args={{ orientation: 'vertical', demo: SBSeparatorExampleDemoType.Vertical }}
/>

<!-- In Menu -->
<Story name="In Menu" args={{ orientation: 'horizontal', demo: SBSeparatorExampleDemoType.Menu }} />
