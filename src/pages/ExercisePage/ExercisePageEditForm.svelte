<!--
  @component

  Form for creating or editing an exercise.
  Handles all form state, validation, and submission.
-->
<script lang="ts">
  import {
    ExerciseProgressionType,
    ExerciseRepRange,
    type WorkoutExercise,
    WorkoutExerciseSchema
  } from '@aneuhold/core-ts-db-lib';
  import type { UUID } from 'crypto';
  import { untrack } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import InfoPopover from '#components/InfoPopover/InfoPopover.svelte';
  import TipBox from '#components/TipBox/TipBox.svelte';
  import equipmentTypeMapService from '#services/documentMapServices/EquipmentTypeMapService/EquipmentTypeMap.service.svelte.ts';
  import exerciseMapService from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.svelte.ts';
  import muscleGroupMapService from '#services/documentMapServices/MuscleGroupMapService/MuscleGroupMap.service.svelte.ts';
  import { currentUserId } from '#stores/derived/currentUserId.ts';
  import Badge from '#ui/Badge/Badge.svelte';
  import Button from '#ui/Button/Button.svelte';
  import Input from '#ui/Input/Input.svelte';
  import Label from '#ui/Label/Label.svelte';
  import Select from '#ui/Select/Select.svelte';
  import SelectContent from '#ui/Select/SelectContent.svelte';
  import SelectItem from '#ui/Select/SelectItem.svelte';
  import SelectTrigger from '#ui/Select/SelectTrigger.svelte';
  import Separator from '#ui/Separator/Separator.svelte';
  import Slider from '#ui/Slider/Slider.svelte';
  import Textarea from '#ui/Textarea/Textarea.svelte';
  import sharedTextConstants from '#util/sharedTextConstants.ts';
  import { cn } from '#util/svelte-shadcn-util.ts';
  import { goto } from '$app/navigation';

  let {
    exercise,
    isNew,
    onCancel
  }: {
    exercise?: WorkoutExercise;
    isNew: boolean;
    onCancel: () => void;
  } = $props();

  // --- Data sources ---

  let allEquipment = $derived(equipmentTypeMapService.allDocs);
  let allMuscleGroups = $derived(muscleGroupMapService.allDocs);

  // --- Form state ---

  let formName = $state('');
  let formEquipmentId = $state<string>('');
  let formRepRange = $state<string>(ExerciseRepRange.Medium);
  let formProgressionType = $state<string>(ExerciseProgressionType.Rep);
  let formPrimary = new SvelteSet<UUID>();
  let formSecondary = new SvelteSet<UUID>();
  let formRestSeconds = $state<number | undefined>(undefined);
  let formNotes = $state('');
  let formJointFatigue = $state<number[]>([0]);
  let formPerceivedEffort = $state<number[]>([0]);
  let formUnusedMuscle = $state<number[]>([0]);

  // Populate form when entering edit mode.
  $effect(() => {
    const ex = exercise;
    const creating = isNew;

    untrack(() => {
      if (ex && !creating) {
        formName = ex.exerciseName;
        formEquipmentId = ex.workoutEquipmentTypeId;
        formRepRange = ex.repRange;
        formProgressionType = ex.preferredProgressionType;
        formPrimary.clear();
        ex.primaryMuscleGroups.forEach((id) => formPrimary.add(id));
        formSecondary.clear();
        ex.secondaryMuscleGroups.forEach((id) => formSecondary.add(id));
        formRestSeconds = ex.restSeconds ?? undefined;
        formNotes = ex.notes ?? '';
        const fg = ex.initialFatigueGuess;
        formJointFatigue = [fg.jointAndTissueDisruption ?? 0];
        formPerceivedEffort = [fg.perceivedEffort ?? 0];
        formUnusedMuscle = [fg.unusedMusclePerformance ?? 0];
      } else if (creating) {
        formName = '';
        formEquipmentId = allEquipment.length > 0 ? allEquipment[0]._id : '';
        formRepRange = 'Medium';
        formProgressionType = 'Rep';
        formPrimary.clear();
        formSecondary.clear();
        formRestSeconds = undefined;
        formNotes = '';
        formJointFatigue = [0];
        formPerceivedEffort = [0];
        formUnusedMuscle = [0];
      }
    });
  });

  let formIsValid = $derived(
    formName.trim().length > 0 && formEquipmentId.length > 0 && formPrimary.size > 0
  );

  // --- Validation UX ---

  let validationAttempted = $state(false);
  let nameFieldRef = $state<HTMLDivElement | null>(null);
  let equipmentFieldRef = $state<HTMLDivElement | null>(null);
  let muscleGroupFieldRef = $state<HTMLDivElement | null>(null);

  $effect(() => {
    if (formIsValid && validationAttempted) {
      validationAttempted = false;
    }
  });

  // --- Helpers ---

  const { jointDescriptions, effortDescriptions, unusedMuscleDescriptions } = sharedTextConstants;

  // --- Muscle group toggle (cycles: unselected -> primary -> secondary -> unselected) ---

  function toggleMuscleGroup(id: UUID) {
    if (formPrimary.has(id)) {
      formPrimary.delete(id);
      formSecondary.add(id);
    } else if (formSecondary.has(id)) {
      formSecondary.delete(id);
    } else {
      formPrimary.add(id);
    }
  }

  // --- Save ---

  function handleSave() {
    if (!formIsValid) {
      validationAttempted = true;
      const firstInvalidRef =
        formName.trim().length === 0
          ? nameFieldRef
          : formEquipmentId.length === 0
            ? equipmentFieldRef
            : formPrimary.size === 0
              ? muscleGroupFieldRef
              : null;
      firstInvalidRef?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const userId = $currentUserId;

    const fatigueGuess = {
      jointAndTissueDisruption: formJointFatigue[0],
      perceivedEffort: formPerceivedEffort[0],
      unusedMusclePerformance: formUnusedMuscle[0]
    };

    const formData = {
      userId,
      exerciseName: formName.trim(),
      workoutEquipmentTypeId: formEquipmentId,
      repRange: formRepRange,
      preferredProgressionType: formProgressionType,
      primaryMuscleGroups: [...formPrimary],
      secondaryMuscleGroups: [...formSecondary],
      restSeconds: formRestSeconds && formRestSeconds > 0 ? formRestSeconds : null,
      notes: formNotes.trim() || null,
      initialFatigueGuess: fatigueGuess
    };

    if (isNew) {
      const doc = WorkoutExerciseSchema.parse(formData);
      exerciseMapService.createNewExercise(doc);
      goto(`/exercise?exerciseId=${doc._id}`, { replace: true });
    } else if (exercise) {
      const parsed = WorkoutExerciseSchema.parse({ ...formData, _id: exercise._id });
      exerciseMapService.updateDoc(exercise._id, (doc) => {
        doc.exerciseName = parsed.exerciseName;
        doc.workoutEquipmentTypeId = parsed.workoutEquipmentTypeId;
        doc.repRange = parsed.repRange;
        doc.preferredProgressionType = parsed.preferredProgressionType;
        doc.primaryMuscleGroups = parsed.primaryMuscleGroups;
        doc.secondaryMuscleGroups = parsed.secondaryMuscleGroups;
        doc.restSeconds = parsed.restSeconds;
        doc.notes = parsed.notes;
        doc.initialFatigueGuess = parsed.initialFatigueGuess;
        doc.lastUpdatedDate = new Date();
        return doc;
      });
      onCancel();
    }
  }
</script>

<form
  class="flex flex-col gap-4"
  onsubmit={(e) => {
    e.preventDefault();
    handleSave();
  }}
>
  <p class="text-xs text-muted-foreground">* Required</p>

  <div
    bind:this={nameFieldRef}
    class={cn(
      'flex flex-col gap-1.5',
      validationAttempted && formName.trim().length === 0 && 'rounded-lg p-2 ring-2 ring-warning/50'
    )}
  >
    <Label for="ex-name">Exercise Name *</Label>
    <Input id="ex-name" placeholder="e.g. Barbell Bench Press" bind:value={formName} />
    <TipBox>
      Be ultra-specific to more accurately track progression. Include tempo, angle, grip-type,
      rep-type, etc. Example: "Barbell Curl - 3s Down, 1s Hold, Normal Up - Shoulder Width
      Underhand"
    </TipBox>
  </div>

  <div
    bind:this={equipmentFieldRef}
    class={cn(
      'flex flex-col gap-1.5',
      validationAttempted && formEquipmentId.length === 0 && 'rounded-lg p-2 ring-2 ring-warning/50'
    )}
  >
    <Label>Equipment *</Label>
    <Select bind:value={formEquipmentId} type="single">
      <SelectTrigger>
        {allEquipment.find((e) => e._id === formEquipmentId)?.title ?? 'Select equipment'}
      </SelectTrigger>
      <SelectContent>
        {#each allEquipment as eq (eq._id)}
          <SelectItem value={eq._id}>{eq.title}</SelectItem>
        {/each}
      </SelectContent>
    </Select>
  </div>

  <div class="grid grid-cols-2 gap-3">
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center gap-2">
        <Label>Rep Range</Label>
        <InfoPopover>
          <p class="mb-2 font-medium">Rep Range Guide</p>
          <ul class="flex flex-col gap-1.5 text-sm">
            <li>
              <strong>Heavy (5-15):</strong> Compound lifts like squats, bench press, deadlifts. Best
              for lifts that aren't practical at higher reps.
            </li>
            <li>
              <strong>Medium (10-20):</strong> Most exercises.
            </li>
            <li>
              <strong>Light (15-30):</strong> Isolation and high-endurance exercises such as calf raises,
              rear delt flyes, etc.
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted-foreground">
            Rep range affects how sets are planned across your mesocycle.
          </p>
        </InfoPopover>
      </div>
      <Select bind:value={formRepRange} type="single">
        <SelectTrigger>{formRepRange}</SelectTrigger>
        <SelectContent>
          <SelectItem value="Heavy">Heavy (5-15)</SelectItem>
          <SelectItem value="Medium">Medium (10-20)</SelectItem>
          <SelectItem value="Light">Light (15-30)</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center gap-2">
        <Label>Progression</Label>
        <InfoPopover>
          <p class="mb-2 font-medium">How this exercise progresses week to week.</p>
          <ul class="flex flex-col gap-1.5 text-sm">
            <li>
              <strong>Rep:</strong> Adds 2 reps each week. Once you pass the top of the rep range, bump
              the weight up by the smallest increment.
            </li>
            <li>
              <strong>Load:</strong> Adds a little weight each week — the smallest increment available,
              or 2% of your current load, whichever is bigger.
            </li>
          </ul>
        </InfoPopover>
      </div>
      <Select bind:value={formProgressionType} type="single">
        <SelectTrigger>{formProgressionType}</SelectTrigger>
        <SelectContent>
          <SelectItem value="Rep">Rep</SelectItem>
          <SelectItem value="Load">Load</SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>

  <!-- Muscle groups -->
  <div
    bind:this={muscleGroupFieldRef}
    class={cn(
      'flex flex-col gap-3 rounded-lg border border-border p-3',
      validationAttempted && formPrimary.size === 0 && 'ring-2 ring-warning/50'
    )}
  >
    <div class="flex flex-col gap-1">
      <Label>Muscle Groups *</Label>
      <p class="text-xs text-muted-foreground">
        At least one primary muscle group is required. Tap once to mark as primary, tap again to
        mark as secondary, tap a third time to remove.
      </p>
    </div>

    <div class="flex flex-wrap gap-1.5">
      {#each allMuscleGroups as mg (mg._id)}
        <Button variant="ghost" class="h-auto p-0" onclick={() => toggleMuscleGroup(mg._id)}>
          <Badge
            variant={formPrimary.has(mg._id)
              ? 'default'
              : formSecondary.has(mg._id)
                ? 'secondary'
                : 'outline'}
          >
            {mg.name}
            {#if formPrimary.has(mg._id)}
              <span class="ml-0.5 text-[10px] opacity-70">1°</span>
            {:else if formSecondary.has(mg._id)}
              <span class="ml-0.5 text-[10px] opacity-70">2°</span>
            {/if}
          </Badge>
        </Button>
      {/each}
    </div>

    {#if formPrimary.size > 0 || formSecondary.size > 0}
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {#if formPrimary.size > 0}
          <span>
            Primary: {[...formPrimary]
              .map((id) => muscleGroupMapService.getMuscleGroupName(id))
              .join(', ')}
          </span>
        {/if}
        {#if formSecondary.size > 0}
          <span>
            Secondary: {[...formSecondary]
              .map((id) => muscleGroupMapService.getMuscleGroupName(id))
              .join(', ')}
          </span>
        {/if}
      </div>
    {/if}
  </div>

  <div class="flex flex-col gap-1.5">
    <Label for="ex-rest">Rest Time (seconds)</Label>
    <Input
      id="ex-rest"
      type="number"
      bind:value={formRestSeconds}
      min="0"
      step="1"
      placeholder="e.g. 120"
    />
  </div>

  <div class="flex flex-col gap-1.5">
    <Label for="ex-notes">Notes</Label>
    <Textarea id="ex-notes" bind:value={formNotes} placeholder="Optional notes..." />
  </div>

  <!-- Fatigue Guess -->
  <Separator />
  <div class="flex items-center gap-2">
    <h2 class="text-base font-medium">Initial Fatigue Guess</h2>
    <InfoPopover>
      These values help position the exercise correctly within your mesocycles. Without them, the
      app can't determine how fatiguing this exercise is relative to others, which affects volume
      and recovery planning.
    </InfoPopover>
  </div>

  <!-- Joint & Tissue Disruption -->
  <div class="flex flex-col gap-2">
    <div class="flex items-center gap-1.5">
      <Label>Joint & Tissue Disruption</Label>
      <InfoPopover>
        <ul class="flex flex-col gap-1.5 text-sm">
          {#each jointDescriptions as desc, i (i)}
            <li><strong>{i}:</strong> {desc}</li>
          {/each}
        </ul>
      </InfoPopover>
    </div>
    <Slider type="multiple" bind:value={formJointFatigue} min={0} max={3} step={1} />
    <div class="flex items-center justify-between">
      <span class="text-sm font-medium">{formJointFatigue[0]}</span>
    </div>
    <p class="text-xs text-muted-foreground">{jointDescriptions[formJointFatigue[0]]}</p>
  </div>

  <!-- Perceived Effort -->
  <div class="flex flex-col gap-2">
    <div class="flex items-center gap-1.5">
      <Label>Perceived Effort</Label>
      <InfoPopover>
        <ul class="flex flex-col gap-1.5 text-sm">
          {#each effortDescriptions as desc, i (i)}
            <li><strong>{i}:</strong> {desc}</li>
          {/each}
        </ul>
      </InfoPopover>
    </div>
    <Slider type="multiple" bind:value={formPerceivedEffort} min={0} max={3} step={1} />
    <div class="flex items-center justify-between">
      <span class="text-sm font-medium">{formPerceivedEffort[0]}</span>
    </div>
    <p class="text-xs text-muted-foreground">{effortDescriptions[formPerceivedEffort[0]]}</p>
  </div>

  <!-- Unused Muscle Performance -->
  <div class="flex flex-col gap-2">
    <div class="flex items-center gap-1.5">
      <Label>Unused Muscle Performance</Label>
      <InfoPopover>
        <ul class="flex flex-col gap-1.5 text-sm">
          {#each unusedMuscleDescriptions as desc, i (i)}
            <li><strong>{i}:</strong> {desc}</li>
          {/each}
        </ul>
      </InfoPopover>
    </div>
    <Slider type="multiple" bind:value={formUnusedMuscle} min={0} max={3} step={1} />
    <div class="flex items-center justify-between">
      <span class="text-sm font-medium">{formUnusedMuscle[0]}</span>
    </div>
    <p class="text-xs text-muted-foreground">
      {unusedMuscleDescriptions[formUnusedMuscle[0]]}
    </p>
  </div>

  <Separator />

  <div class="flex gap-2">
    <Button type="submit">Save</Button>
    <Button variant="outline" type="button" onclick={onCancel}>Cancel</Button>
  </div>
</form>
