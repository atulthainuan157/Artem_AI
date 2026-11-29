import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Button from './Button';
import Badge from './Badge';
import { cn } from '@/lib/utils';

describe('Button and Badge contrast class merging', () => {
  it('preserves text-background alongside text-body-lg on gradient buttons', () => {
    render(
      <Button variant="gradient" size="lg" disabled>
        Sign In
      </Button>,
    );

    const btn = screen.getByRole('button', { name: 'Sign In' });
    expect(btn).toHaveClass('bg-text-primary');
    expect(btn).toHaveClass('text-background');
    expect(btn).toHaveClass('text-body-lg');
  });

  it('preserves text-white alongside text-body on danger and primary buttons', () => {
    render(
      <>
        <Button variant="danger" size="md">
          Sign Out
        </Button>
        <Button variant="primary" size="md">
          Continue
        </Button>
      </>,
    );

    const dangerBtn = screen.getByRole('button', { name: 'Sign Out' });
    expect(dangerBtn).toHaveClass('bg-[#DC2626]');
    expect(dangerBtn).toHaveClass('text-white');
    expect(dangerBtn).toHaveClass('text-body');

    const primaryBtn = screen.getByRole('button', { name: 'Continue' });
    expect(primaryBtn).toHaveClass('bg-cobalt');
    expect(primaryBtn).toHaveClass('text-white');
    expect(primaryBtn).toHaveClass('text-body');
  });

  it('preserves badge text color alongside text-caption and text-body-sm', () => {
    render(
      <Badge variant="success" size="sm">
        Verified
      </Badge>,
    );

    const badge = screen.getByText('Verified');
    expect(badge).toHaveClass('text-emerald');
    expect(badge).toHaveClass('text-caption');
  });

  it('allows caller text colors to override while retaining custom font sizes', () => {
    expect(cn('text-white', 'text-body', 'text-amber-accent')).toBe('text-body text-amber-accent');
  });
});
