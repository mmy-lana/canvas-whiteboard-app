import type { ToolId } from '../types/document'
import { IconButton } from '../atoms/IconButton'
import { Tooltip } from '../atoms/Tooltip'
import { KeyboardHint } from './KeyboardHint'
import { TOOL_META } from './toolMeta'

export interface ToolButtonProps {
  tool: ToolId
  active: boolean
  onSelect(tool: ToolId): void
}

export function ToolButton({ tool, active, onSelect }: ToolButtonProps) {
  const meta = TOOL_META[tool]
  return (
    <Tooltip
      content={
        <span className="flex items-center gap-2">
          {meta.label}
          {meta.kbd && <KeyboardHint>{meta.kbd}</KeyboardHint>}
        </span>
      }
    >
      <IconButton label={meta.label} active={active} onClick={() => onSelect(tool)}>
        {meta.icon}
      </IconButton>
    </Tooltip>
  )
}