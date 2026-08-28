import type { UiScale } from '../types/document'
import { useWhiteboard } from '../state/WhiteboardContext'
import { SegmentedControl } from '../atoms/SegmentedControl'

const OPTIONS: { value: UiScale; label: string }[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'default', label: 'Default' },
  { value: 'large', label: 'Large' },
]

export interface ToolbarScaleControlProps {
  className?: string
}

/** Compact / Default / Large control for the floating toolbar scale. */
export function ToolbarScaleControl({ className }: ToolbarScaleControlProps) {
  const { state, dispatch } = useWhiteboard()
  return (
    <SegmentedControl
      value={state.ui.uiScale}
      options={OPTIONS}
      onChange={(uiScale) => dispatch({ type: 'SET_UI', patch: { uiScale } })}
      ariaLabel="Toolbar size"
      size="sm"
      className={className}
    />
  )
}
