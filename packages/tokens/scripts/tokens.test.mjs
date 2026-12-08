import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../dist/tokens.css', import.meta.url), 'utf8');

test('every brand, mode and density has a block', () => {
  for (const sel of ['[data-brand="illuminaite"]', '[data-brand="inline"]', '[data-mode="dark"]', '[data-density="compact"]']) {
    assert.ok(css.includes(sel), `missing ${sel}`);
  }
});

test('semantic and component tokens reference variables, never raw colours', () => {
  const blocks = css.split('}').filter((b) => /\[data-mode|\[data-brand\] \{|:root, \[data-brand\] \{/.test(b));
  for (const b of blocks) {
    for (const line of b.split('\n').filter((l) => l.includes('--color-') || l.includes('--ai-') || l.includes('--component-'))) {
      assert.doesNotMatch(line.split(':').slice(1).join(':'), /#[0-9a-f]{3,8}\b/i, line.trim());
    }
  }
});

test('no unresolved {references} leak into CSS', () => {
  assert.doesNotMatch(css, /\{[a-z]+\.[a-z0-9.-]+\}/i);
});
