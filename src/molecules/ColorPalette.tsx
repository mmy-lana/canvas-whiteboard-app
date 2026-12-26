import { useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { getTheme } from '../domain/themes/themes'
import { ColorSwatch } from '../atoms/ColorSwatch'
import { Divider } from '../atoms/Divider'

export interface ColorPaletteProps {
  value: string
  onChange(color: string): void
}

/** Normalize #RGB / #RRGGBB / RGB / RRGGBB to lowercase #rrggbb, or null if invalid. */
function normalizeHex(input: string): string | null {
  const hex = input.trim().replace(/^#/, '')
  if (!/^[0-9a-fA-F]{3}$/.test(hex) && !/^[0-9a-fA-F]{6}$/.test(hex)) return null
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
  return `#${full.toLowerCase()}`
}

/** Theme-native swatches (default + accent + neon) with a custom picker and hex field. */
export function ColorPalette({ value, onChange }: ColorPaletteProps) {
  const { state } = useWhiteboard()
  const theme = getTheme(state.theme)
  // A theme's accent can be one of its neon swatches; dedupe so the strip never
  // renders two swatches with the same colour (and React's key stays unique).
  const colors = [...new Set([theme.defaultStroke, theme.accent, ...theme.neon])]
  const [hex, setHex] = useState<string | null>(null)

  return (
    <div className="flex items-center gap-1.5">
      {colors.map((color) => (
        <ColorSwatch
          key={color}
          color={color}
          label={`Stroke color ${color}`}
          selected={value.toLowerCase() === color.toLowerCase()}
          onSelect={onChange}
        />
      ))}
      <Divider orientation="vertical" className="mx-1 h-5" />
      <label className="relative inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-edge-strong">
        <input
          type="color"
          aria-label="Custom stroke color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <span className="pointer-events-none h-4 w-4 rounded-full" style={{ backgroundColor: value }} />
      </label>
      <input
        type="text"
        maxLength={7}
        value={hex ?? value}
        onChange={(e) => {
          const next = e.target.value
          setHex(next)
          const normalized = normalizeHex(next)
          if (normalized) onChange(normalized)
        }}
        onBlur={() => setHex(null)}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          e.stopPropagation()
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => e.stopPropagation()}
        onPointerDown={(e: PointerEvent<HTMLInputElement>) => e.stopPropagation()}
        aria-label="Hex color"
        spellCheck={false}
        autoComplete="off"
        className="h-6 w-20 rounded-md border border-edge bg-hover px-1.5 font-mono text-xs text-ink-muted focus:border-accent focus:outline-none"
      />
    </div>
  )
}