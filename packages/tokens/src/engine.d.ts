export interface BrandOptions { seed: string; radius?: number; font?: string; neutralTint?: number; panelHueShift?: number; neutralHueShift?: number }
export declare function generateBrand(opts: BrandOptions): Record<string, string>;
export declare function brandStyle(opts: BrandOptions): Record<`--${string}`, string>;
export declare function contrast(a: string, b: string): number;
export declare function luminance(hex: string): number;
export declare function hexToRgb(hex: string): [number, number, number];
export declare function rgbToHex(rgb: [number, number, number]): string;
export declare function rgbToOklch(rgb: [number, number, number]): [number, number, number];
export declare function oklchToHex(lch: [number, number, number]): string;
