import { Slider } from '../atoms/Slider'

export interface StrokeWidthControlProps {
  value: number
  onChange(value: number): void
}

export function StrokeWidthControl({ value, onChange }: StrokeWidthControlProps) {
  return (
    <Slider
      value={value}
      min={1}
      max={24}
      step={1}
      label="Stroke width"
      valueLabel={`${value} px`}
      onValueChange={onChange}
    />
  )
}