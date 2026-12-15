// Concatenates every component stylesheet into dist/styles.css (tokens first).
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const pkg = process.cwd();
const src = path.join(pkg, 'src');
const out = ["@import '@illuminaite/tokens/tokens.css';"];
async function walk(dir) {
  for (const e of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (e.name.endsWith('.css')) out.push(`/* ${path.relative(src, p)} */\n` + (await readFile(p, 'utf8')));
  }
}
await walk(src);
await writeFile(path.join(pkg, 'dist', 'styles.css'), out.join('\n'));
