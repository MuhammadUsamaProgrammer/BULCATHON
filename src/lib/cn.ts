import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Tailwind merge aware of the project's custom design tokens. */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'bg-image': ['bg-action', 'bg-brand', 'bg-circuit'],
    },
  },
});

/**
 * Joins conditional class names and resolves Tailwind conflicts so that a
 * caller's override (e.g. `hidden sm:inline-flex`) beats a component default.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
