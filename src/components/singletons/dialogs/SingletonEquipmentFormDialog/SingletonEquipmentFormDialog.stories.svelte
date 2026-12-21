<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SBSingletonEquipmentFormDialogExample from './SBSingletonEquipmentFormDialogExample.svelte';

  const { Story } = defineMeta({
    tags: ['!autodocs'],
    title: 'Singletons/EquipmentFormDialog',
    component: SBSingletonEquipmentFormDialogExample
  });
</script>

<Story name="Default" />
