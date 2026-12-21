<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import SBDropdownMenuExample from './SBDropdownMenuExample.svelte';

  const { Story } = defineMeta({
    title: 'UI Components/DropdownMenu',
    component: SBDropdownMenuExample,
    args: {
      menuType: 'simple',
      triggerText: 'Open Menu'
    }
  });
</script>

<!-- Simple Menu -->
<Story name="Simple" />

<!-- With Groups -->
<Story name="With Groups" args={{ menuType: 'with-groups' }} />

<!-- With Checkboxes -->
<Story name="With Checkboxes" args={{ menuType: 'with-checkboxes' }} />

<!-- With Radio Group -->
<Story name="With Radio Group" args={{ menuType: 'with-radio' }} />

<!-- With Submenu -->
<Story name="With Submenu" args={{ menuType: 'with-submenu' }} />
