<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SBSingletonCalibrationFormDialogExample from './SBSingletonCalibrationFormDialogExample.svelte';

  const { Story } = defineMeta({
    title: 'Singletons/CalibrationFormDialog',
    tags: ['!autodocs'],
    component: SBSingletonCalibrationFormDialogExample
  });
</script>

<Story name="Default" />
