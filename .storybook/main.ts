import type { StorybookConfig } from '@storybook/sveltekit';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx|svelte)'],
  addons: ['@storybook/addon-links', '@storybook/addon-docs', '@storybook/addon-themes'],
  framework: {
    name: '@storybook/sveltekit',
    options: {}
  },
  viteFinal(config) {
    const updatedConfig = mergeConfig(config, {
      // Paths here seem to be from the root directory
      server: {
        fs: {
          allow: ['./docs/officialAssets']
        }
      }
    });
    return updatedConfig;
  },
  storySorts: [
    {
      order: [
        'Full App',
        'Pages',
        'Components',
        'Singletons',
        'UI Components',
        'Design System',
        '*'
      ]
    }
  ]
};
export default config;
