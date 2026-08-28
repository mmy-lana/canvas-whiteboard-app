import { useWhiteboard } from '../state/WhiteboardContext'
import { getTheme } from '../domain/themes/themes'
import { ColorSwatch } from '../atoms/ColorSwatch'
import { Divider } from '../atoms/Divider'

export interface ColorPaletteProps {
  value: string
  onChange(color: string): void
}

/** Theme-native swatches (default + accent + neon) with a custom picker. */
export function ColorPalette({ value, onChange }: ColorPaletteProps) {
  const { state } = useWhiteboard()
  const theme = getTheme(state.theme)
  const colors = [theme.defaultStroke, theme.accent, ...theme.neon]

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
    </div>
  )
}