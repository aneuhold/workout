<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { createInvisibleArgTypes } from '#storybook/storybookUtil.ts';
  import SBCalendarExample from './SBCalendarExample.svelte';

  const { Story } = defineMeta({
    title: 'UI Components/Calendar',
    component: SBCalendarExample,
    argTypes: {
      ...createInvisibleArgTypes('ref', 'value', 'placeholder', 'children'),
      captionLayout: {
        control: { type: 'select' },
        options: ['dropdown', 'dropdown-months', 'dropdown-years']
      },
      numberOfMonths: {
        control: { type: 'number', min: 1, max: 3 }
      },
      hideGrid: {
        control: { type: 'boolean' }
      }
    },
    args: {
      captionLayout: 'dropdown',
      numberOfMonths: 1,
      hideGrid: false
    }
  });
</script>

<!-- Default Calendar -->
<Story name="Default" />

<!-- Calendar with Month Dropdown Only -->
<Story name="Dropdown Months" args={{ captionLayout: 'dropdown-months' }} />

<!-- Calendar with Year Dropdown Only -->
<Story name="Dropdown Years" args={{ captionLayout: 'dropdown-years' }} />

<!-- Multiple Months -->
<Story name="Multiple Months" args={{ numberOfMonths: 2 }} />

<!-- Month Year Picker (no day grid) -->
<Story name="Month Year Picker" args={{ captionLayout: 'dropdown', hideGrid: true }} />
