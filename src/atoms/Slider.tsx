import { useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { clamp, roundTo } from '../lib/math'

export interface SliderProps {
  value: number
  min: number
  max: number
  step?: number
  label?: string
  unit?: string
  onValueChange(value: number): void
}

/** Radix slider with a typeable numeric readout, skinned with blueprint tokens. */
export function Slider({ value, min, max, step = 1, label, unit, onValueChange }: SliderProps) {
  const [raw, setRaw] = useState<string | null>(null)

  /** Clamp the typed value to min/max/step and commit it (blur + Enter). */
  const commit = () => {
    if (raw === null) return
    const trimmed = raw.trim()
    setRaw(null)
    if (trimmed === '') return
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) return
    onValueChange(clamp(roundTo(parsed, step), min, max))
  }

  return (
    <div className="flex items-center gap-2">
      <SliderPrimitive.Root
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onValueChange(v[0])}
        aria-label={label ?? 'Slider'}
        className="relative flex h-4 w-20 shrink-0 touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-hover">
          <SliderPrimitive.Range className="absolute h-full rounded-full bg-accent" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block h-3.5 w-3.5 cursor-grab rounded-full border border-edge-strong bg-panel-solid shadow transition-transform hover:scale-110 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
      </SliderPrimitive.Root>
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        value={raw ?? String(value)}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={commit}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          e.stopPropagation()
          if (e.key === 'Enter') commit()
        }}
        onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => e.stopPropagation()}
        onPointerDown={(e: PointerEvent<HTMLInputElement>) => e.stopPropagation()}
        aria-label={label ? `${label} value` : 'Slider value'}
        className="h-6 w-12 shrink-0 rounded-md border border-edge bg-hover px-1 text-right text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
      />
      {unit !== undefined && <span className="shrink-0 text-xs text-ink-muted">{unit}</span>}
    </div>
  )
}