import clsx from 'clsx'

export interface ColorSwatchProps {
  color: string
  label: string
  selected?: boolean
  onSelect(color: string): void
}

export function ColorSwatch({ color, label, selected = false, onSelect }: ColorSwatchProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={() => onSelect(color)}
      className={clsx(
        'h-6 w-6 shrink-0 cursor-pointer rounded-full border transition-transform duration-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        selected ? 'scale-110 border-edge-strong ring-2 ring-accent/60' : 'border-black/20 hover:scale-110',
      )}
      style={{ backgroundColor: color }}
    />
  )
}