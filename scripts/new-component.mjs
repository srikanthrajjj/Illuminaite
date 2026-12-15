#!/usr/bin/env node
// Scaffolds a component with everything the quality gates expect.
// Usage: pnpm new ComponentName --tier core|ai
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import path from 'node:path';

const [name, ...rest] = process.argv.slice(2);
const tier = rest[rest.indexOf('--tier') + 1] ?? 'core';
if (!name || !/^[A-Z][A-Za-z0-9]+$/.test(name)) {
  console.error('Usage: pnpm new ComponentName --tier core|ai   (PascalCase name)');
  process.exit(1);
}
if (!['core', 'ai'].includes(tier)) { console.error('--tier must be core or ai'); process.exit(1); }

const pkg = tier === 'ai' ? 'ai' : 'react';
const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const dir = path.join('packages', pkg, 'src', name);
const exists = await access(dir).then(() => true, () => false);
if (exists) { console.error(`${dir} already exists`); process.exit(1); }
await mkdir(dir, { recursive: true });

const files = {
  [`${name}.tsx`]: `import type { HTMLAttributes, ReactNode } from 'react';

export interface ${name}Props extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** TODO: one sentence on what ${name} is for. See ${name}.spec.md. */
export function ${name}({ className, children, ...rest }: ${name}Props) {
  return (
    <div {...rest} className={['ill-${kebab}', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
`,
  [`${name}.css`]: `/* Tokens only: no raw colours, sizes or durations (pnpm lint:tokens). */
.ill-${kebab} {
  color: var(--color-text-primary);
}
`,
  [`${name}.test.tsx`]: `import { render, screen } from '@testing-library/react';
import { ${name} } from './${name}.js';

describe('${name}', () => {
  it('renders its content', () => {
    render(<${name}>Hello</${name}>);
    expect(screen.getByText('Hello')).toBeTruthy();
  });
});
`,
  [`${name}.spec.md`]: `# ${name}

Status: draft · Tier: ${tier} · Owner: TODO

## Purpose
What problem it solves, and when NOT to use it.

## Anatomy and props
| Prop | Type | Default | Notes |
| --- | --- | --- | --- |

## States
- [ ] Default  - [ ] Hover  - [ ] Focus  - [ ] Disabled  - [ ] Loading  - [ ] Error  - [ ] Empty

## Accessibility
Role, keyboard behaviour, what screen readers announce.

## Copy
Default strings (annotate in code with /* copy:<kind> */) and voice rules that apply.

## Tokens
New component tokens needed in packages/tokens/src/semantic.tokens.json.
`,
};
for (const [f, c] of Object.entries(files)) await writeFile(path.join(dir, f), c);

const story = `import type { Meta, StoryObj } from '@storybook/react-vite';
import { ${name} } from '@illuminaite/${pkg}';

const meta = {
  title: '${tier === 'ai' ? 'AI' : 'Core'}/${name.replace(/([a-z])([A-Z])/g, '$1 $2')}',
  component: ${name},
  args: { children: '${name}' },
} satisfies Meta<typeof ${name}>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
`;
await writeFile(path.join('apps', 'storybook', 'stories', `${name}.stories.tsx`), story);

const indexPath = path.join('packages', pkg, 'src', 'index.ts');
const index = await readFile(indexPath, 'utf8');
await writeFile(indexPath, index + `export { ${name}, type ${name}Props } from './${name}/${name}.js';\n`);

await mkdir('.changeset', { recursive: true });
await writeFile(path.join('.changeset', `add-${kebab}.md`), `---\n'@illuminaite/${pkg}': minor\n---\n\nAdd ${name} component.\n`);

console.log(`Created ${name} in ${dir}
  - ${name}.tsx, ${name}.css, ${name}.test.tsx, ${name}.spec.md
  - apps/storybook/stories/${name}.stories.tsx
  - export added to packages/${pkg}/src/index.ts
  - changeset added
Next: fill in the spec, add tokens, then run pnpm storybook.`);
