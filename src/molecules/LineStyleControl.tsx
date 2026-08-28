import type { DashStyle } from '../types/shapes'
import { SegmentedControl } from '../atoms/SegmentedControl'

export interface LineStyleControlProps {
  value: DashStyle
  onChange(value: DashStyle): void
}

export function LineStyleControl({ value, onChange }: LineStyleControlProps) {
  return (
    <SegmentedControl<DashStyle>
      value={value}
      ariaLabel="Line style"
      size="sm"
      onChange={onChange}
      options={[
        { value: 'solid', label: 'Solid' },
        { value: 'dashed', label: 'Dashed' },
      ]}
    />
  )
}