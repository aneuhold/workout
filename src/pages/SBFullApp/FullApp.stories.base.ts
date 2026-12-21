import type { defineMeta } from '@storybook/sveltekit';
import { link } from '@storybook/sveltekit/navigation.mock';
import { mocked } from 'storybook/test';
import { FullAppScenario } from '#services/MockScenarioService/types.ts';
import { createEnumArgType, createInvisibleArgTypes } from '#storybook/storybookUtil.ts';
import { goto } from '$app/navigation';
import SBFullAppExample from './SBFullAppExample.svelte';
import routeState from './sbFullAppRouteState.svelte.ts';

const sbFullAppMetaBase: Parameters<typeof defineMeta>[0] = {
  title: 'Full App',
  component: SBFullAppExample,
  parameters: {
    layout: 'fullscreen'
  },
  beforeEach: () => {
    link.mockImplementation((href) => {
      routeState.navigate(href);
    });
    mocked(goto).mockImplementation((url, opts) => {
      routeState.navigate(url.toString(), opts?.replace);
      return Promise.resolve();
    });
  },
  argTypes: {
    scenario: createEnumArgType(FullAppScenario),
    ...createInvisibleArgTypes('route')
  },
  args: {
    scenario: FullAppScenario.MidTrainingWithHistory
  }
};

export default sbFullAppMetaBase;
