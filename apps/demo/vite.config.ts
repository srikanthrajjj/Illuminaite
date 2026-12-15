import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Client demo: the Ask home screens (Aisha, employee; Rahul, network support), no Storybook chrome.
// Screens live in apps/storybook/stories/ask-home and are imported directly, so the demo never drifts.
export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: ['../..'] } },
});
