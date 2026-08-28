import { Toggle } from '../atoms/Toggle'

export interface FillControlProps {
  filled: boolean
  onChange(filled: boolean): void
}

export function FillControl({ filled, onChange }: FillControlProps) {
  return <Toggle checked={filled} onCheckedChange={onChange} label="Fill shape" />
}