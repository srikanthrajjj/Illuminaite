import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button.js';

describe('Button', () => {
  it('fires onPress from mouse and keyboard', async () => {
    const onPress = vi.fn();
    render(<Button onPress={onPress}>Save</Button>);
    const btn = screen.getByRole('button', { name: 'Save' });
    await userEvent.click(btn);
    btn.focus();
    await userEvent.keyboard('{Enter}');
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('blocks presses and announces progress while loading', async () => {
    const onPress = vi.fn();
    render(<Button isLoading onPress={onPress}>Save</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('progressbar', { name: 'Working' })).toBeTruthy();
  });

  it('exposes variant for styling', () => {
    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole('button').getAttribute('data-variant')).toBe('danger');
  });
});
