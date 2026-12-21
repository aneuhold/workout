<!--
  @component

  Summary card showing stats grid and optional Create / Save buttons. When the
  button is disabled, the reasons are listed directly above it.
-->
<script lang="ts">
  import stringFormatService from '#services/StringFormat.service.ts';
  import AlertDialog from '#ui/AlertDialog/AlertDialog.svelte';
  import AlertDialogAction from '#ui/AlertDialog/AlertDialogAction.svelte';
  import AlertDialogCancel from '#ui/AlertDialog/AlertDialogCancel.svelte';
  import AlertDialogContent from '#ui/AlertDialog/AlertDialogContent.svelte';
  import AlertDialogDescription from '#ui/AlertDialog/AlertDialogDescription.svelte';
  import AlertDialogFooter from '#ui/AlertDialog/AlertDialogFooter.svelte';
  import AlertDialogHeader from '#ui/AlertDialog/AlertDialogHeader.svelte';
  import AlertDialogTitle from '#ui/AlertDialog/AlertDialogTitle.svelte';
  import Button from '#ui/Button/Button.svelte';
  import Card from '#ui/Card/Card.svelte';
  import CardContent from '#ui/Card/CardContent.svelte';
  import CardHeader from '#ui/Card/CardHeader.svelte';
  import CardTitle from '#ui/Card/CardTitle.svelte';
  import Separator from '#ui/Separator/Separator.svelte';

  let {
    totalWeeks,
    totalSessions,
    uniqueExercises,
    cycleTypeLabel,
    invalidReasons = [],
    onCreate,
    onSave
  }: {
    totalWeeks: number;
    totalSessions: number;
    uniqueExercises: number;
    cycleTypeLabel: string;
    invalidReasons?: string[];
    onCreate?: () => void;
    onSave?: () => void;
  } = $props();

  const action = $derived(onCreate ?? onSave);
  const isCreateMode = $derived(!!onCreate);

  let confirmOpen = $state(false);
</script>

<Card>
  <CardHeader>
    <CardTitle>Summary</CardTitle>
  </CardHeader>
  <CardContent class="flex flex-col gap-4">
    <div class="grid grid-cols-2 gap-3">
      <div class="flex flex-col">
        <span class="text-xs text-muted-foreground">Total Duration</span>
        <span class="text-sm font-medium">{stringFormatService.pluralize(totalWeeks, 'week')}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-xs text-muted-foreground">Total Sessions</span>
        <span class="text-sm font-medium">{totalSessions}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-xs text-muted-foreground">Unique Exercises</span>
        <span class="text-sm font-medium">{uniqueExercises}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-xs text-muted-foreground">Cycle Type</span>
        <span class="text-sm font-medium">{cycleTypeLabel}</span>
      </div>
    </div>

    {#if action}
      <Separator />
      {#if invalidReasons.length > 0}
        <ul class="list-inside list-disc text-sm text-destructive">
          {#each invalidReasons as reason (reason)}
            <li>{reason}</li>
          {/each}
        </ul>
      {/if}
      <Button
        size="lg"
        class="w-full"
        disabled={invalidReasons.length > 0}
        onclick={() => (confirmOpen = true)}
      >
        {isCreateMode ? 'Create Mesocycle' : 'Save Changes'}
      </Button>
    {/if}
  </CardContent>
</Card>

{#if action}
  <AlertDialog bind:open={confirmOpen}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {isCreateMode ? 'Create this mesocycle?' : 'Save changes?'}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {#if isCreateMode}
            This will create a mesocycle with {stringFormatService.pluralize(
              totalSessions,
              'session'
            )} across
            {stringFormatService.pluralize(totalWeeks, 'week')}. Settings can be edited until you
            start the mesocycle.
          {:else}
            This will regenerate the mesocycle with {stringFormatService.pluralize(
              totalSessions,
              'session'
            )} across
            {stringFormatService.pluralize(totalWeeks, 'week')}. All existing session data will be
            replaced.
          {/if}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Go Back</AlertDialogCancel>
        <AlertDialogAction onclick={action}>
          {isCreateMode ? 'Create' : 'Save Changes'}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
{/if}
