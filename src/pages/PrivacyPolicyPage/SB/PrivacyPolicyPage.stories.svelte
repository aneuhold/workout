<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import PrivacyPolicyPage from '../PrivacyPolicyPage.svelte';

  const { Story } = defineMeta({
    title: 'Pages/PrivacyPolicyPage',
    tags: ['!autodocs'],
    component: PrivacyPolicyPage,
    parameters: {
      layout: 'fullscreen'
    }
  });
</script>

<Story name="Default" />
