import type { UiScale } from '../types/document'

export type { UiScale }

/**
 * Container sizing (padding + base font + gap) for the given toolbar UI scale.
 * Sizing is done via layout/font classes instead of CSS `transform: scale()`
 * so centered bars stay centered and are never thrown off-screen or clipped.
 */
export function toolbarScaleClass(scale: UiScale): string {
  if (scale === 'compact') return 'scale-90 px-2 py-1 text-xs gap-1 transition-transform duration-150'
  if (scale === 'large') return 'scale-110 px-4 py-2 text-base gap-2 transition-transform duration-150'
  return 'scale-100 px-3 py-1.5 text-sm gap-1.5 transition-transform duration-150'
}
