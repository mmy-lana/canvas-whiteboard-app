import { useEffect } from 'react'
import type { ThemeId } from '../types/document'
import { getTheme, themeToCss } from '../domain/themes/themes'

/** Apply the active theme's color-scheme + theme-color to the document. */
export function useTheme(themeId: ThemeId): void {
  useEffect(() => {
    themeToCss(getTheme(themeId))
  }, [themeId])
}