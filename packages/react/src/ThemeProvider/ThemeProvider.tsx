import { useMemo, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import type { Brand, Density, Mode } from '@illuminaite/tokens';
import { brandStyle } from '@illuminaite/tokens/engine';

export interface ThemeProviderProps extends HTMLAttributes<HTMLDivElement> {
  /** A built-in brand. Its seed colour comes from @illuminaite/tokens/brands.json. */
  brand?: Brand;
  mode?: Mode;
  density?: Density;
  /**
   * Re-theme everything from one colour. The theme engine generates every accent and
   * neutral step for both modes, and picks readable text colours by measured contrast.
   */
  seed?: string;
  /** Base control radius in px when using `seed`. Surfaces get 1.5x. */
  radius?: number;
  /** CSS font-family stack when using `seed`. */
  font?: string;
  children: ReactNode;
}

/**
 * Sets a theme root. All three attributes are always set together so token
 * var() chains resolve correctly, including for nested themes.
 */
export function ThemeProvider({
  brand = 'illuminaite', mode = 'dark', density = 'comfortable', seed, radius, font, className, style, children, ...rest
}: ThemeProviderProps) {
  const seedStyle = useMemo(() => (seed ? brandStyle({ seed, radius, font }) : undefined), [seed, radius, font]);
  return (
    <div
      {...rest}
      data-brand={brand}
      data-mode={mode}
      data-density={density}
      style={{ ...(seedStyle as CSSProperties), ...style }}
      className={['ill-theme', className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}
