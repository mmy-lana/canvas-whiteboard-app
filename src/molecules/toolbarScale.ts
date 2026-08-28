import type { UiScale } from '../types/document'

export type { UiScale }

/**
 * Container sizing (padding + base font + gap) for the given toolbar UI scale.
 * Sizing is done via layout/font classes instead of CSS `transform: scale()`
 * so centered bars stay centered and are never thrown off-screen or clipped.
 */
export function toolbarScaleClass(scale: UiScale): string {
  if (scale === 'compact') return 'px-2 py-1 text-xs gap-1'
  if (scale === 'large') return 'px-4 py-2.5 text-base gap-2'
  return 'px-3 py-1.5 text-sm gap-1.5'
}
