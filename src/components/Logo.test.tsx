import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from '@/components/Logo';

describe('Logo', () => {
  it('intenta logo.svg, luego logo.png y al final solo el texto', () => {
    render(<Logo />);
    const first = screen.getByTestId('brand-logo');
    expect(first.getAttribute('src')).toMatch(/logo\.svg$/);

    fireEvent.error(first);
    const second = screen.getByTestId('brand-logo');
    expect(second.getAttribute('src')).toMatch(/logo\.png$/);

    fireEvent.error(second);
    expect(screen.queryByTestId('brand-logo')).not.toBeInTheDocument();
    expect(screen.getByText('SporixData')).toBeInTheDocument();
  });
});
