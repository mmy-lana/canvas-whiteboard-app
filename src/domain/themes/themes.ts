import type { ThemeId } from '../../types/document'
import type { Theme } from './themeTypes'

export const THEMES: Record<ThemeId, Theme> = {
  navy: {
    id: 'navy',
    name: 'Dark Navy Blueprint',
    colorScheme: 'dark',
    canvasBg: '#0B192C',
    gridColor: 'rgba(34, 211, 238, 0.14)',
    gridMajorColor: 'rgba(34, 211, 238, 0.42)',
    gridMajorEvery: 5,
    defaultStroke: '#22D3EE',
    accent: '#22D3EE',
    chalk: '#F5F5F0',
    neon: ['#22D3EE', '#A78BFA', '#F472B6', '#34D399', '#FBBF24'],
    selection: '#22D3EE',
    handleFill: '#0B192C',
    handleStroke: '#22D3EE',
    textColor: '#E2E8F0',
    frameFill: 'rgba(34, 211, 238, 0.06)',
    frameStroke: 'rgba(34, 211, 238, 0.55)',
    snapIndicator: '#34D399',
    uiPanel: 'rgba(255, 255, 255, 0.05)',
    uiPanelSolid: '#0F2037',
    uiBorder: 'rgba(255, 255, 255, 0.12)',
    uiBorderStrong: 'rgba(255, 255, 255, 0.24)',
    uiText: '#E2E8F0',
    uiTextMuted: '#8FA3BF',
    uiHover: 'rgba(255, 255, 255, 0.09)',
  },
  chalk: {
    id: 'chalk',
    name: 'Chalkboard Black',
    colorScheme: 'dark',
    canvasBg: '#1A1A1A',
    gridColor: 'rgba(245, 245, 240, 0.08)',
    gridMajorColor: 'rgba(245, 245, 240, 0.26)',
    gridMajorEvery: 5,
    defaultStroke: '#F5F5F0',
    accent: '#E8E4FF',
    chalk: '#F5F5F0',
    neon: ['#F5F5F0', '#FFD166', '#EF476F', '#06D6A0', '#118AB2'],
    selection: '#E8E4FF',
    handleFill: '#1A1A1A',
    handleStroke: '#E8E4FF',
    textColor: '#F5F5F0',
    frameFill: 'rgba(245, 245, 240, 0.05)',
    frameStroke: 'rgba(245, 245, 240, 0.5)',
    snapIndicator: '#06D6A0',
    uiPanel: 'rgba(255, 255, 255, 0.05)',
    uiPanelSolid: '#242424',
    uiBorder: 'rgba(255, 255, 255, 0.12)',
    uiBorderStrong: 'rgba(255, 255, 255, 0.24)',
    uiText: '#F5F5F0',
    uiTextMuted: '#A3A3A3',
    uiHover: 'rgba(255, 255, 255, 0.09)',
  },
  grid: {
    id: 'grid',
    name: 'Technical Grid Paper',
    colorScheme: 'light',
    canvasBg: '#FFFFFF',
    gridColor: 'rgba(15, 23, 42, 0.09)',
    gridMajorColor: 'rgba(15, 23, 42, 0.22)',
    gridMajorEvery: 5,
    defaultStroke: '#0F172A',
    accent: '#0284C7',
    chalk: '#F5F5F0',
    neon: ['#0F172A', '#0284C7', '#0D9488', '#B45309', '#BE123C'],
    selection: '#0284C7',
    handleFill: '#FFFFFF',
    handleStroke: '#0284C7',
    textColor: '#0F172A',
    frameFill: 'rgba(2, 132, 199, 0.05)',
    frameStroke: 'rgba(2, 132, 199, 0.5)',
    snapIndicator: '#0D9488',
    uiPanel: 'rgba(15, 23, 42, 0.04)',
    uiPanelSolid: '#FFFFFF',
    uiBorder: 'rgba(15, 23, 42, 0.12)',
    uiBorderStrong: 'rgba(15, 23, 42, 0.24)',
    uiText: '#0F172A',
    uiTextMuted: '#526581',
    uiHover: 'rgba(15, 23, 42, 0.07)',
  },
}

export const THEME_LIST: Theme[] = [THEMES.navy, THEMES.chalk, THEMES.grid]

export function getTheme(id: ThemeId): Theme {
  return THEMES[id]
}

/** Theme whose colors map to the active `[data-theme]` CSS scope. */
export function themeToCss(theme: Theme): void {
  const root = document.documentElement
  root.dataset.theme = theme.id
  root.style.colorScheme = theme.colorScheme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme.canvasBg)
}