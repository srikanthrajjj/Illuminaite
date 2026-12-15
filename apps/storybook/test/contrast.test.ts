// WCAG contrast for the key text/background token pairs, per brand and mode, read from the built CSS.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const css = readFileSync(require.resolve('@illuminaite/tokens/tokens.css'), 'utf8');

function blocks() {
  const out: { selector: string; vars: Record<string, string> }[] = [];
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const vars: Record<string, string> = {};
    for (const d of m[2]!.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[d[1]!] = d[2]!.trim();
    out.push({ selector: m[1]!.trim(), vars });
  }
  return out;
}

function resolveTheme(brand: string, mode: string) {
  const vars: Record<string, string> = {};
  for (const b of blocks()) {
    const s = b.selector;
    const applies = s.includes(':root') || s.includes('[data-brand]') && !s.includes('="') ||
      s.includes(`[data-brand="${brand}"]`) || s.includes(`[data-mode="${mode}"]`) || s.includes('[data-density="comfortable"]');
    if (s.includes('@media')) continue;
    if (applies) Object.assign(vars, b.vars);
  }
  const get = (name: string, depth = 0): string => {
    const v = vars[name];
    if (!v || depth > 20) throw new Error(`unresolved --${name}`);
    const ref = /^var\(--([\w-]+)\)$/.exec(v);
    return ref ? get(ref[1]!, depth + 1) : v;
  };
  return get;
}

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

const pairs: [fg: string, bg: string, min: number][] = [
  ['color-text-primary', 'color-surface-base', 4.5],
  ['color-text-secondary', 'color-surface-base', 4.5],
  ['color-text-muted', 'color-surface-base', 4.5],
  ['color-text-on-accent', 'color-accent-default', 4.5],
  ['color-accent-text', 'color-surface-base', 4.5],
  ['color-danger-text', 'color-danger-subtle', 4.5],
  ['color-text-primary', 'ai-surface', 4.5],
  ['color-text-on-accent', 'color-danger-default', 4.5],
  ['color-focus-ring', 'color-surface-base', 3],
];

describe.each([['illuminaite', 'light'], ['illuminaite', 'dark'], ['inline', 'light'], ['inline', 'dark']])('%s / %s', (brand, mode) => {
  const get = resolveTheme(brand, mode);
  it.each(pairs)('%s on %s', (fg, bg, min) => {
    expect(ratio(get(fg), get(bg))).toBeGreaterThanOrEqual(min);
  });
});
