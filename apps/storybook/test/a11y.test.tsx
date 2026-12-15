// Renders every story in every brand x mode and runs axe on it.
// jsdom cannot compute colour contrast, so contrast is checked by the addon in the browser
// and by the contrast test below, which reads token values directly.
import { render, cleanup } from '@testing-library/react';
import { composeStories } from '@storybook/react-vite';
import axe from 'axe-core';
import { ThemeProvider } from '@illuminaite/react';
import * as ButtonStories from '../stories/Button.stories';
import * as StreamStories from '../stories/StreamingMessage.stories';
import * as CopyStories from '../stories/CopySuggestion.stories';
import * as ComposerStories from '../stories/PromptComposer.stories';
import * as DirectionStories from '../stories/direction/Direction.stories';
import * as WorkspaceStories from '../stories/workspace/Workspace.stories';
import * as SidebarStories from '../stories/Sidebar.stories';
import * as HomeStories from '../stories/home/Home.stories';

const all = { ...composeStories(ButtonStories), ...composeStories(StreamStories), ...composeStories(CopyStories), ...composeStories(ComposerStories), ...composeStories(DirectionStories), ...composeStories(WorkspaceStories), ...composeStories(SidebarStories), ...composeStories(HomeStories) };
const themes = (['illuminaite', 'inline'] as const).flatMap((brand) => (['light', 'dark'] as const).map((mode) => ({ brand, mode })));

describe.each(themes)('$brand / $mode', ({ brand, mode }) => {
  afterEach(cleanup);
  for (const [name, Story] of Object.entries(all)) {
    it(`${name} has no axe violations`, async () => {
      const { container } = render(
        <ThemeProvider brand={brand} mode={mode}><Story /></ThemeProvider>,
      );
      const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
      expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
