<!--
  @component

  Button that exits demo mode, returning the tab to the real stores and API.

  Fixed to the bottom left, raised above the NavBar on mobile.
-->
<script lang="ts">
  import demoModeService from '#services/DemoModeService/DemoMode.service.svelte.ts';
  import Button from '#ui/Button/Button.svelte';
</script>

<Button
  class="[view-transition-name:match-element] animate-fade-in-up fixed-safe top-auto right-auto bottom-[calc(var(--spacing-bottom-nav)+var(--spacing-safe-bottom))] z-40 m-4 bg-warning text-background hover:bg-warning/80 md:bottom-safe-bottom"
  title="Exit demo mode"
  onclick={() => demoModeService.exit()}
>
  Exit Demo
</Button>
