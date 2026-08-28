import type { ReactNode } from 'react'
import type { ToolId } from '../types/document'
import {
  IconArrow,
  IconBrush,
  IconDimension,
  IconDiamond,
  IconEllipse,
  IconLasso,
  IconLine,
  IconPan,
  IconRect,
  IconSelect,
  IconStamp,
  IconText,
} from '../atoms/icons'

export interface ToolMeta {
  label: string
  kbd: string
  icon: ReactNode
}

/** Static tool metadata shared by the dock and tool buttons (labels, shortcuts, icons). */
export const TOOL_META: Record<ToolId, ToolMeta> = {
  select: { label: 'Select', kbd: 'V', icon: <IconSelect /> },
  brush: { label: 'Brush', kbd: 'B', icon: <IconBrush /> },
  line: { label: 'Line', kbd: 'L', icon: <IconLine /> },
  rect: { label: 'Rectangle', kbd: 'R', icon: <IconRect /> },
  ellipse: { label: 'Ellipse', kbd: 'O', icon: <IconEllipse /> },
  diamond: { label: 'Diamond', kbd: 'D', icon: <IconDiamond /> },
  arrow: { label: 'Arrow', kbd: 'A', icon: <IconArrow /> },
  text: { label: 'Text', kbd: 'T', icon: <IconText /> },
  lasso: { label: 'Lasso', kbd: 'M', icon: <IconLasso /> },
  dimension: { label: 'Dimension', kbd: 'N', icon: <IconDimension /> },
  pan: { label: 'Pan', kbd: 'H', icon: <IconPan /> },
  stamp: { label: 'Stamp', kbd: '', icon: <IconStamp /> },
}