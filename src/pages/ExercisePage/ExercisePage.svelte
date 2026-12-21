<!--
  @component

  Full-page exercise detail, edit, and creation view.
  Supports view mode (read-only), edit mode, and new exercise creation.
-->
<script lang="ts">
  import type { UUID } from 'crypto';
  import BackButton from '#components/BackButton/BackButton.svelte';
  import exerciseMapService from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.svelte.ts';
  import Button from '#ui/Button/Button.svelte';
  import ExercisePageEditForm from './ExercisePageEditForm.svelte';
  import ExercisePageViewMode from './ExercisePageViewMode.svelte';

  let {
    exerciseId,
    isNew
  }: {
    exerciseId: UUID | null;
    isNew: boolean;
  } = $props();

  // --- Data ---

  let exercise = $derived(
    exerciseId ? exerciseMapService.allDocs.find((e) => e._id === exerciseId) : undefined
  );

  let cto = $derived(exerciseId ? exerciseMapService.getCTO(exerciseId) : undefined);

  // --- Mode ---

  let editOverride = $state<boolean | null>(null);
  let editMode = $derived(editOverride !== null ? editOverride : isNew);

  function handleCancel() {
    if (isNew) {
      history.back();
    } else {
      editOverride = false;
    }
  }
</script>

<div class="flex flex-col gap-4 p-4">
  <!-- Header -->
  <div class="flex items-center gap-2">
    <BackButton />
    {#if editMode}
      <h1 class="text-xl font-semibold">{isNew ? 'New Exercise' : 'Edit Exercise'}</h1>
    {:else if exercise}
      <h1 class="text-xl font-semibold">{exercise.exerciseName}</h1>
    {/if}
  </div>

  {#if editMode}
    <ExercisePageEditForm {exercise} {isNew} onCancel={handleCancel} />
  {:else if exercise}
    <ExercisePageViewMode {exercise} {cto} onEdit={() => (editOverride = true)} />
  {:else}
    <p class="text-sm text-muted-foreground">Exercise not found.</p>
    <Button variant="outline" onclick={() => history.back()}>Back to Library</Button>
  {/if}
</div>
