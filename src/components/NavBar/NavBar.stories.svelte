<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import { link } from '@storybook/sveltekit/navigation.mock';
  import type { ComponentProps } from 'svelte';
  import NavBar from './NavBar.svelte';

  // Shared ref so the link mock can mutate the active story's args
  let state: ComponentProps<typeof NavBar> = {
    currentPath: '/'
  };

  const { Story } = defineMeta({
    title: 'Components/NavBar',
    tags: ['!autodocs'],
    component: NavBar,
    beforeEach: () => {
      link.mockImplementation((href) => {
        state.currentPath = href;
      });
    }
  });

  /**
   * Assigns the current story's args to a shared ref at instantiation so the link mock can
   * update them on click.
   *
   * @param args - The current story's args.
   */
  function captureArgs(args: ComponentProps<typeof NavBar>): ComponentProps<typeof NavBar> {
    state = args;
    return args;
  }
</script>

<Story name="Default" args={{ currentPath: '/' }} globals={{ viewport: null }}>
  {#snippet template(args)}
    <NavBar {...captureArgs(args)} />
  {/snippet}
</Story>

<Story name="Mobile" args={{ currentPath: '/' }} globals={{ viewport: { value: 'mobile' } }}>
  {#snippet template(args)}
    <NavBar {...captureArgs(args)} />
  {/snippet}
</Story>
