import type { ThemeId } from '../../types/document'

/** Complete token set for one blueprint theme (canvas + UI glass + accents). */
export interface Theme {
  id: ThemeId
  name: string
  colorScheme: 'dark' | 'light'
  /** Canvas background color. */
  canvasBg: string
  /** Base grid line/dot color. */
  gridColor: string
  /** Every Nth grid line gets this stronger color. */
  gridMajorColor: string
  gridMajorEvery: number
  /** Default stroke color for freshly drawn shapes. */
  defaultStroke: string
  /** Brand accent (selection, handles, UI highlights). */
  accent: string
  /** Chalk-white accent (used on chalk theme). */
  chalk: string
  /** Neon accent palette offered in the color picker. */
  neon: string[]
  /** Selection bbox / handle color. */
  selection: string
  /** Fill color of transform handles. */
  handleFill: string
  handleStroke: string
  /** Default text color on canvas. */
  textColor: string
  /** Frame rectangle decorations. */
  frameFill: string
  frameStroke: string
  /** Magnetic snap indicator color. */
  snapIndicator: string
  /** UI chrome (glassmorphism) tokens. */
  uiPanel: string
  uiPanelSolid: string
  uiBorder: string
  uiBorderStrong: string
  uiText: string
  uiTextMuted: string
  uiHover: string
}