import type { UiScale } from '../types/document'

export type { UiScale }

/** Tailwind scale utility class for the given toolbar UI scale. */
export function toolbarScaleClass(scale: UiScale): string {
  if (scale === 'compact') return 'scale-90'
  if (scale === 'large') return 'scale-110'
  return 'scale-100'
}
