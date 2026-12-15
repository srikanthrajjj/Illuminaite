import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateBrand, contrast } from '../src/engine.js';

// Any seed a designer might pick must still give readable buttons and focus rings in both modes.
const seeds = ['#39FF88', '#C6FF3D', '#EC521F', '#3F50F5', '#8B5CF6', '#22D3EE', '#FFD400', '#111111', '#FF2D55'];

for (const seed of seeds) {
  test(`seed ${seed} produces accessible pairs`, () => {
    const v = generateBrand({ seed });
    assert.ok(contrast(v['brand-accent-seed'], v['brand-on-seed']) >= 4.5, 'dark button text');
    assert.ok(contrast(v['brand-accent-600'], v['brand-on-accent-600']) >= 4.5, 'light button text');
    assert.ok(contrast(v['brand-accent-600'], '#ffffff') >= 3, 'light focus ring on white');
    for (const k of ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']) assert.match(v[`brand-accent-${k}`], /^#[0-9a-f]{6}$/);
  });
}

test('the scale gets darker step by step', () => {
  const v = generateBrand({ seed: '#39FF88' });
  const L = ['50', '200', '400', '600', '800', '950'].map((k) => contrast(v[`brand-accent-${k}`], '#000000'));
  for (let i = 1; i < L.length; i++) assert.ok(L[i] < L[i - 1]);
});
