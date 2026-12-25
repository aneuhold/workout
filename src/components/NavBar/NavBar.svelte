<!--
  @component

  Responsive navigation bar. Renders as a fixed bottom bar on mobile and a
  fixed left sidebar on desktop (md breakpoint).
-->
<script lang="ts">
  import type { WorkoutSession } from '@aneuhold/core-ts-db-lib';
  import {
    type Icon,
    IconBarbell,
    IconCalendar,
    IconChartBar,
    IconHome,
    IconList,
    IconStopwatch
  } from '@tabler/icons-svelte';
  import mesocycleMapService from '#services/documentMapServices/MesocycleMapService/MesocycleMap.service.svelte.ts';
  import sessionMapService from '#services/documentMapServices/SessionMapService/SessionMap.service.svelte.ts';
  import { navBarItems } from '#util/navInfo.ts';

  let { currentPath }: { currentPath: string } = $props();

  const iconMap: Record<string, Icon> = {
    IconHome,
    IconBarbell,
    IconList,
    IconChartBar,
    IconCalendar,
    IconStopwatch
  };

  /**
   * Resolves the link for a nav item. The Sessions item links to the
   * in-progress session, unless the Sessions tab is already active, in which
   * case it links to the sessions list.
   *
   * @param itemUrl The nav item's base URL
   * @param path The current pathname
   */
  function getHref(itemUrl: string, path: string): string {
    if (itemUrl === '/sessions' && !isActive(itemUrl, path)) {
      const mesocycleSession = mesocycleMapService.activeAndNextSessions.inProgressSession;
      if (mesocycleSession) {
        return `/session?sessionId=${mesocycleSession._id}`;
      }
      const freeFormSession: WorkoutSession | undefined =
        sessionMapService.freeFormSessions.inProgress[0];
      if (freeFormSession) {
        return `/session?sessionId=${freeFormSession._id}`;
      }
    }
    return itemUrl;
  }

  function isActive(itemUrl: string, path: string): boolean {
    if (itemUrl === '/') return path === '/';
    if (itemUrl === '/sessions') return path.startsWith('/session');
    return path.startsWith(itemUrl);
  }
</script>

<!-- View transition is specified just so it participates in that part of the UI when they happen -->
<nav
  class="[view-transition-name:match-element] bg-sidebar border-sidebar-border fixed-safe top-auto bottom-0 z-40 flex border-t pb-safe-bottom md:top-[calc(var(--spacing-top-nav)+var(--spacing-safe-top))] md:right-auto md:w-48 md:flex-col md:border-t-0 md:border-r"
>
  {#each navBarItems as item (item.url)}
    <a
      href={getHref(item.url, currentPath)}
      data-testid={`nav-${item.shortTitle.toLowerCase()}`}
      class="flex flex-1 flex-col items-center justify-center gap-0.5 py-2 transition-colors
        md:flex-initial md:flex-row md:items-center md:justify-start md:gap-3 md:rounded-md md:px-3 md:py-2.5
        {isActive(item.url, currentPath)
        ? 'text-primary md:bg-sidebar-accent'
        : 'text-sidebar-foreground/60 hover:text-sidebar-foreground active:text-primary md:hover:bg-sidebar-accent/50 md:active:bg-sidebar-accent'}"
    >
      {#if item.iconName && iconMap[item.iconName]}
        {@const Icon = iconMap[item.iconName]}
        <Icon size={24} stroke={1.5} />
      {/if}
      <span class="text-[10px] leading-tight md:text-sm">{item.shortTitle}</span>
    </a>
  {/each}
</nav>
