import type { ToolId } from '../types/document'
import { Divider } from '../atoms/Divider'
import { ToolButton } from './ToolButton'

export interface ToolbarGroupProps {
  tools: ToolId[]
  activeTool: ToolId
  onSelect(tool: ToolId): void
  label?: string
  /** Render the group vertically (desktop rail) or horizontally (bottom dock). */
  orientation?: 'vertical' | 'horizontal'
}

export function ToolbarGroup({ tools, activeTool, onSelect, label, orientation = 'vertical' }: ToolbarGroupProps) {
  const buttons = (
    <div
      role="group"
      aria-label={label}
      className={orientation === 'vertical' ? 'flex flex-col gap-1' : 'flex items-center gap-1'}
    >
      {tools.map((tool) => (
        <ToolButton key={tool} tool={tool} active={tool === activeTool} onSelect={onSelect} />
      ))}
    </div>
  )
  if (orientation === 'horizontal') return buttons
  return (
    <div className="flex flex-col items-center gap-2">
      {buttons}
      <Divider orientation="vertical" className="h-1.5" />
    </div>
  )
}