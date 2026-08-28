import { Slider } from '../atoms/Slider'

export interface FontSizeControlProps {
  value: number
  onChange(value: number): void
}

/** Font size stepper/slider (12px–72px) for text shapes. */
export function FontSizeControl({ value, onChange }: FontSizeControlProps) {
  return (
    <Slider
      value={value}
      min={12}
      max={72}
      step={1}
      label="Font size"
      valueLabel={`${value} px`}
      onValueChange={onChange}
    />
  )
}
