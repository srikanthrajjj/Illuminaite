import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: [
    // Order here sets the sidebar order: Prototype first, Archive last.
    '../stories/ask-home/*.stories.tsx',
    '../stories/Introduction.mdx',
    '../stories/*.stories.tsx',
    '../stories/{app,itsm,workspace,home,glass,direction}/*.stories.tsx',
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  docs: { defaultName: 'Docs' },
};
export default config;
