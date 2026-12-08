# Illuminaite

One AI-native design system for **Illuminaite** and **Inline**: shared tokens, accessible React components, AI components (streaming, copy suggestion) and a brand voice engine, managed in Storybook.

## Quick start

```bash
pnpm install
pnpm build        # tokens -> packages -> Storybook
pnpm storybook    # http://localhost:6006, switch Brand / Mode / Density in the toolbar
pnpm check        # everything CI runs
```

Node 22+ and pnpm 10+.

## Packages

| Package | What it is |
| --- | --- |
| `@illuminaite/tokens` | DTCG token source (`src/*.tokens.json`) compiled to runtime-themeable CSS variables and a typed TS map |
| `@illuminaite/react` | Core components on React Aria: `ThemeProvider`, `Button` |
| `@illuminaite/ai` | AI-native components: `PromptComposer`, `StreamingMessage`, `useTextStream`, `replayStream`, `CopySuggestion` |
| `@illuminaite/voice` | Brand voice files, `lintCopy`, suggester adapters; `@illuminaite/voice/claude` for the server |
| `apps/storybook` | The workspace: docs, playgrounds, a11y and contrast tests |

## Using it in an app

```tsx
import { ThemeProvider, Button } from '@illuminaite/react';
import { StreamingMessage, useTextStream } from '@illuminaite/ai';
import '@illuminaite/react/styles.css';
import '@illuminaite/ai/styles.css';

<ThemeProvider brand="illuminaite" mode="dark" density="compact">
  <Button onPress={save}>Save</Button>
</ThemeProvider>
```

Copy suggestions call your backend, never the model directly from the browser:

```ts
// server (e.g. POST /api/copy)
import { createClaudeSuggester } from '@illuminaite/voice/claude';
import { voices } from '@illuminaite/voice';
const suggest = createClaudeSuggester({ voice: voices.illuminaite }); // reads ANTHROPIC_API_KEY
// client
import { createHttpSuggester } from '@illuminaite/voice';
<CopySuggestion suggester={createHttpSuggester('/api/copy')} ... />
```

## Change the whole theme from one colour

Each brand is one line in `packages/tokens/src/brands.json` (`seed`, `radius`, `font`). The theme engine (`@illuminaite/tokens/engine`) generates the full accent and neutral scales in OKLCH, for light and dark, and picks readable text colours by measured contrast. Illuminaite is neon green `#39FF88`, dark-first.

At runtime, pass a seed to re-theme a subtree instantly:

```tsx
<ThemeProvider seed="#39FF88" radius={12} mode="dark">…</ThemeProvider>
```

Try it in Storybook under **Theme Studio**.

## How theming works

Tokens have three layers: **primitive** (raw values) → **semantic** (meaning, per brand and mode) → **component**. Every layer compiles to CSS variables that reference the layer below with `var()`, so setting `data-brand`, `data-mode` and `data-density` on a theme root re-themes everything with no rebuild. A theme root always sets all three (use `ThemeProvider`).

## Adding a component

```bash
pnpm new StatusBadge --tier core   # or --tier ai
```

Creates the component, styles, test, spec page, story, export and changeset. Fill in the spec first, then build until stories and tests pass.

## Quality gates (CI on every pull request)

1. Build and type check.
2. Unit tests.
3. axe accessibility check on every story, in both brands and both modes.
4. WCAG contrast check on key token pairs, per brand and mode.
5. Token lint: no raw colours, pixel sizes or durations in component CSS.
6. Copy lint: default UI strings (marked `/* copy:<kind> */`) must pass both brand voices.

## Releasing

`pnpm changeset` on each change; packages are versioned together. Breaking changes are batched into majors with a migration note.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/decisions](docs/decisions).

## Shared Storybook

Every push to a pull request publishes Storybook to [Chromatic](https://www.chromatic.com), which gives the team a link per branch and a visual review of what changed. CI runs this step only when the `CHROMATIC_PROJECT_TOKEN` repository secret is set, and skips it otherwise (for example on forks).
