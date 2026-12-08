import type { HTMLAttributes, ReactNode } from 'react';
import type { Brand, Density, Mode } from '@illuminaite/tokens';

export interface ThemeProviderProps extends HTMLAttributes<HTMLDivElement> {
  brand?: Brand;
  mode?: Mode;
  density?: Density;
  children: ReactNode;
}

/**
 * Sets a theme root. All three attributes are always set together so token
 * var() chains resolve correctly, including for nested themes.
 */
export function ThemeProvider({ brand = 'mitra', mode = 'light', density = 'comfortable', className, children, ...rest }: ThemeProviderProps) {
  return (
    <div
      {...rest}
      data-brand={brand}
      data-mode={mode}
      data-density={density}
      className={['ill-theme', className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}
