import * as SliderPrimitive from '@radix-ui/react-slider'

export interface SliderProps {
  value: number
  min: number
  max: number
  step?: number
  label?: string
  valueLabel?: string
  onValueChange(value: number): void
}

/** Radix slider with a labeled thumb, skinned with blueprint tokens. */
export function Slider({ value, min, max, step = 1, label, valueLabel, onValueChange }: SliderProps) {
  return (
    <div className="flex items-center gap-3">
      <SliderPrimitive.Root
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onValueChange(v[0])}
        aria-label={label ?? 'Slider'}
        className="relative flex h-4 min-w-0 flex-1 touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-hover">
          <SliderPrimitive.Range className="absolute h-full rounded-full bg-accent" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block h-3.5 w-3.5 rounded-full border border-edge-strong bg-panel-solid shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
      </SliderPrimitive.Root>
      {valueLabel !== undefined && (
        <span className="tabular-nums w-9 shrink-0 text-right text-xs text-ink-muted">{valueLabel}</span>
      )}
    </div>
  )
}