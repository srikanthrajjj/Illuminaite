import type { Preview } from '@storybook/react-vite';
import { ThemeProvider } from '@illuminaite/react';
import '@illuminaite/react/styles.css';
import '@illuminaite/ai/styles.css';
import './fonts.css';

const preview: Preview = {
  globalTypes: {
    brand: {
      description: 'Product brand',
      toolbar: { title: 'Brand', icon: 'paintbrush', items: [{ value: 'illuminaite', title: 'Illuminaite' }, { value: 'inline', title: 'Inline' }], dynamicTitle: true },
    },
    mode: {
      description: 'Colour mode',
      toolbar: { title: 'Mode', icon: 'mirror', items: [{ value: 'light', title: 'Light' }, { value: 'dark', title: 'Dark' }], dynamicTitle: true },
    },
    density: {
      description: 'Density',
      toolbar: { title: 'Density', icon: 'component', items: [{ value: 'comfortable', title: 'Comfortable' }, { value: 'compact', title: 'Compact' }], dynamicTitle: true },
    },
  },
  initialGlobals: { brand: 'illuminaite', mode: 'dark', density: 'comfortable' },
  decorators: [
    (Story, { globals, parameters }) => (
      <ThemeProvider brand={globals.brand} mode={globals.mode} density={globals.density} style={{ padding: parameters.bleed ? 0 : 40, minHeight: '100%', boxSizing: 'border-box' }}>
        <Story />
      </ThemeProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
    controls: { expanded: true },
    options: { storySort: { order: ['Introduction', 'Illuminaite One', 'Theme Studio', 'Showcase', 'Foundations', 'Core', 'AI'] } },
  },
};
export default preview;
