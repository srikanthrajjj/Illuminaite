import { forwardRef, type ReactNode } from 'react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'highlight';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps extends Omit<AriaButtonProps, 'children' | 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a progress indicator, keeps the width stable and blocks presses. */
  isLoading?: boolean;
  /** Announced to screen readers while loading. */
  loadingLabel?: string;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', isLoading = false, loadingLabel = /* copy:label */ 'Working', iconStart, iconEnd, className, children, isDisabled, ...rest },
  ref,
) {
  return (
    <AriaButton
      {...rest}
      ref={ref}
      isDisabled={isDisabled}
      isPending={isLoading}
      data-variant={variant}
      data-size={size}
      className={['ill-button', className].filter(Boolean).join(' ')}
    >
      {iconStart && <span className="ill-button__icon" aria-hidden>{iconStart}</span>}
      <span className="ill-button__label">{children}</span>
      {iconEnd && <span className="ill-button__icon" aria-hidden>{iconEnd}</span>}
      {isLoading && (
        <span className="ill-button__spinner" role="progressbar" aria-label={loadingLabel} aria-valuetext={loadingLabel} />
      )}
    </AriaButton>
  );
});
