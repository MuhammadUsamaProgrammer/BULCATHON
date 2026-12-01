import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('lets later display utilities override earlier ones', () => {
    expect(cn('inline-flex items-center', 'hidden sm:inline-flex')).toBe(
      'items-center hidden sm:inline-flex',
    );
  });

  it('keeps custom design-token utilities that do not conflict', () => {
    expect(cn('bg-action text-white', 'mt-4')).toBe('bg-action text-white mt-4');
    expect(cn('text-fg', 'text-fg-muted')).toBe('text-fg-muted');
  });

  it('drops falsy values', () => {
    const hidden = false;
    expect(cn('a', hidden && 'b', undefined, null, 'c')).toBe('a c');
  });
});
