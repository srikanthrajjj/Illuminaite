// Token lint: component code must use tokens, never raw colours, sizes or durations.
// Allowed raw values: 0, 1px and 2px (hairlines and focus rings), percentages, em-based icon sizes, unitless numbers.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const roots = ['packages/react/src', 'packages/ai/src'];
const rules = [
  { re: /#[0-9a-f]{3,8}\b/gi, msg: 'raw hex colour' },
  { re: /\b(rgb|rgba|hsl|hsla|oklch)\(/gi, msg: 'raw colour function' },
  { re: /(?<![\w-])(?!(?:0|1|2)px)\d+(\.\d+)?px\b/g, msg: 'raw pixel size (use a space/radius/size token)' },
  { re: /(?<![\w-])\d+(\.\d+)?m?s\b(?![\w-])/g, msg: 'raw duration (use a motion token)' },
];
let failures = 0, files = 0;
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (e.name.endsWith('.css')) await check(p);
  }
}
async function check(file) {
  files++;
  const lines = (await readFile(file, 'utf8')).split('\n');
  lines.forEach((line, i) => {
    if (/token-lint-ignore|^\s*@media/.test(line) || /^\s*(\/\*|\*)/.test(line)) return;
    for (const { re, msg } of rules) {
      for (const m of line.matchAll(re)) {
        failures++;
        console.error(`${file}:${i + 1}  ${msg}: "${m[0]}"`);
      }
    }
  });
}
for (const r of roots) await walk(r);
console.log(`token lint: ${files} stylesheets checked, ${failures} issue(s)`);
process.exit(failures ? 1 : 0);
