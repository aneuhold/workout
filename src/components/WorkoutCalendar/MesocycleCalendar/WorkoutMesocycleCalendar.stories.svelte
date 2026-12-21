<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { createNumberArgTypes, createTextArgTypes } from '#storybook/storybookUtil.ts';
  import SBWorkoutMesocycleCalendarExample from './SBWorkoutMesocycleCalendarExample.svelte';

  const { Story } = defineMeta({
    title: 'Components/WorkoutMesocycleCalendar',
    component: SBWorkoutMesocycleCalendarExample,
    argTypes: {
      ...createNumberArgTypes('microcycleCount', 'microcycleLengthDays', 'completedSessionCount'),
      ...createTextArgTypes('restDays', 'startDate'),
      hasRecoveryExercises: { control: 'boolean' }
    },
    args: {
      microcycleCount: 6,
      microcycleLengthDays: 8,
      restDays: '0,6',
      startDate: '2026-03-29',
      completedSessionCount: 0,
      plannedSessionCountPerMicrocycle: 5,
      hasRecoveryExercises: false
    }
  });
</script>

<Story name="Default Preview" />

<Story name="In-Progress Early" args={{ completedSessionCount: 5 }} />

<Story name="Eight-Day Microcycle" args={{ microcycleLengthDays: 8, restDays: '0,7' }} />

<Story name="Minimal Plan" args={{ microcycleCount: 2, microcycleLengthDays: 5, restDays: '4' }} />

<Story name="In-Progress Near Deload" args={{ completedSessionCount: 15 }} />

<Story name="In-Progress In Deload" args={{ completedSessionCount: 20 }} />

<Story name="All Completed" args={{ completedSessionCount: 30 }} />

<Story
  name="With Recovery Exercises"
  args={{ completedSessionCount: 10, hasRecoveryExercises: true }}
/>
