// Illuminaite theme engine: one seed colour -> a complete, accessible brand palette.
// Pure JS, no dependencies. Used at build time (brand token files) and at runtime (ThemeProvider seed, Theme Studio).

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
}
export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((c) => Math.round(clamp(c) * 255).toString(16).padStart(2, '0')).join('');
}
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function rgbToOklch(rgb) {
  const [r, g, b] = rgb.map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}
function oklchToLinear([L, C, H]) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
/** OKLCH -> hex, reducing chroma until the colour fits in sRGB. */
export function oklchToHex([L, C, H]) {
  let c = C;
  for (let i = 0; i < 40; i++) {
    const lin = oklchToLinear([L, c, H]);
    if (lin.every((v) => v >= -1e-4 && v <= 1 + 1e-4)) return rgbToHex(lin.map((v) => toGam(clamp(v))));
    c *= 0.93;
  }
  return rgbToHex(oklchToLinear([L, 0, H]).map((v) => toGam(clamp(v))));
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const STEPS = { 50: 0.97, 100: 0.935, 200: 0.89, 300: 0.84, 400: 0.76, 500: 0.66, 600: 0.5, 700: 0.43, 800: 0.36, 900: 0.29, 950: 0.21 };
// Dark steps are lifted (canvas ~0.19 L) so dark mode reads as deep grey-green, not black.
const NEUTRAL = { 0: 1, 25: 0.985, 50: 0.965, 100: 0.925, 200: 0.87, 300: 0.78, 400: 0.69, 500: 0.56, 600: 0.47, 700: 0.45, 800: 0.37, 850: 0.33, 900: 0.29, 925: 0.26, 950: 0.235, 1000: 0.205 };
// Brand panel: a deep, low-chroma tone for sidebars and hero surfaces.
const PANEL = { ink: 0.2, deep: 0.25, base: 0.31, raised: 0.37, line: 0.42, muted: 0.8, text: 0.97 };
const INK = '#0a0b0d';
const PAPER = '#ffffff';

/**
 * Generates the brand layer from one seed colour.
 * @param {{ seed: string, radius?: number, font?: string, neutralTint?: number, panelHueShift?: number, neutralHueShift?: number }} opts
 *   radius: base control radius in px (surfaces get radius * 1.5). neutralTint: 0..1, how much of the seed hue the greys carry.
 * @returns {Record<string,string>} CSS custom properties (names without the leading --)
 */
export function generateBrand({ seed, radius = 12, font, neutralTint = 0.5, panelHueShift = 0, neutralHueShift = 0 }) {
  const [sL, sC, H] = rgbToOklch(hexToRgb(seed));
  const vars = {};
  for (const [k, L] of Object.entries(STEPS)) {
    // Keep chroma high near the seed's own lightness, taper at the ends.
    const c = sC * (1 - Math.abs(L - sL) * 0.55) * (L > 0.93 ? 0.45 : 1);
    vars[`brand-accent-${k}`] = oklchToHex([L, c, H]);
  }
  vars['brand-accent-seed'] = rgbToHex(hexToRgb(seed));
  const nc = 0.012 * neutralTint;
  for (const [k, L] of Object.entries(NEUTRAL)) vars[`brand-neutral-${k}`] = k === '0' ? PAPER : oklchToHex([L, nc, H + neutralHueShift]);
  const pH = H + panelHueShift;
  for (const [k, L] of Object.entries(PANEL)) {
    const c = k === 'text' ? 0.012 : k === 'muted' ? 0.03 : Math.min(0.042, sC * 0.3);
    vars[`brand-panel-${k}`] = oklchToHex([L, c, pH]);
  }

  // Readable text on the accent, chosen per mode by measured contrast.
  vars['brand-on-seed'] = contrast(seed, INK) >= contrast(seed, PAPER) ? INK : PAPER;
  vars['brand-on-accent-600'] = contrast(vars['brand-accent-600'], PAPER) >= 4.5 ? PAPER : INK;

  vars['brand-radius-control'] = `${radius}px`;
  vars['brand-radius-surface'] = `${Math.round(radius * 1.5)}px`;
  vars['brand-radius-pill'] = '999px';
  if (font) vars['brand-font-sans'] = font;
  return vars;
}

/** Inline style object for React (keys prefixed with --). */
export function brandStyle(opts) {
  return Object.fromEntries(Object.entries(generateBrand(opts)).map(([k, v]) => [`--${k}`, v]));
}
