import type { ToolController } from '../../types/tools'
import type { ToolId } from '../../types/document'
import { selectTool } from './selectTool'
import { brushTool } from './brushTool'
import { lineTool } from './lineTool'
import { rectTool } from './rectTool'
import { ellipseTool } from './ellipseTool'
import { diamondTool } from './diamondTool'
import { arrowTool } from './arrowTool'
import { textTool } from './textTool'
import { lassoTool } from './lassoTool'
import { dimensionTool } from './dimensionTool'
import { panTool } from './panTool'
import { stampTool } from './stampTool'

export const TOOL_REGISTRY: Record<ToolId, ToolController> = {
  select: selectTool,
  brush: brushTool,
  line: lineTool,
  rect: rectTool,
  ellipse: ellipseTool,
  diamond: diamondTool,
  arrow: arrowTool,
  text: textTool,
  lasso: lassoTool,
  dimension: dimensionTool,
  pan: panTool,
  stamp: stampTool,
}

export function getTool(tool: ToolId): ToolController {
  return TOOL_REGISTRY[tool]
}