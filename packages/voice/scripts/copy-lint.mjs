#!/usr/bin/env node
// CI copy lint: finds `copy` annotations in component source and checks them against both brand voices.
// Annotate default UI strings like:  /* copy:error */ 'Something went wrong. Try again.'
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { lintCopy, voices } from '../dist/index.js';

const roots = process.argv.slice(2);
const files = [];
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (/\.(tsx?|mdx)$/.test(e.name) && !/\.(test|stories)\./.test(e.name)) files.push(p);
  }
}
for (const r of roots) await walk(r).catch(() => {});

const re = /\/\*\s*copy:([a-z-]+)\s*\*\/\s*(['"`])((?:\\.|(?!\2).)*)\2/g;
let count = 0, failures = 0;
for (const f of files) {
  const src = await readFile(f, 'utf8');
  for (const m of src.matchAll(re)) {
    count++;
    const [, kind, , text] = m;
    for (const voice of Object.values(voices)) {
      for (const issue of lintCopy(text, kind, voice)) {
        failures++;
        const line = src.slice(0, m.index).split('\n').length;
        console.error(`${f}:${line} [${voice.brand}] ${issue.rule}: ${issue.message}  "${text}"`);
      }
    }
  }
}
console.log(`copy lint: ${count} strings checked, ${failures} issue(s)`);
process.exit(failures ? 1 : 0);
