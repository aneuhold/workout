import type { defineMeta } from '@storybook/addon-svelte-csf';
import { FullAppScenario } from '#services/MockScenarioService/types.ts';
import { createEnumArgType, createInvisibleArgTypes } from '#storybook/storybookUtil.ts';
import SBFullAppExample from './SBFullAppExample.svelte';
import routeState from './sbFullAppRouteState.svelte.ts';

const sbFullAppMetaBase: Parameters<typeof defineMeta>[0] = {
  title: 'Full App',
  component: SBFullAppExample,
  parameters: {
    layout: 'fullscreen',
    sveltekit_experimental: {
      hrefs: {
        '/.*': {
          callback: (url: string) => {
            routeState.navigate(url);
          },
          asRegex: true
        }
      },
      navigation: {
        goto: (url: string | URL, opts?: { replace?: boolean }) => {
          routeState.navigate(typeof url === 'string' ? url : url.toString(), opts?.replace);
          return Promise.resolve();
        }
      }
    }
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
