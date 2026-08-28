import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { StampKind, StampShape } from '../../types/shapes'
import type { Vec2 } from '../../types/common'
import { createStamp } from '../shapes/shapeFactories'
import { stampDefaultSize } from '../stamps/stampCatalog'

let activeKind: StampKind = 'database'

export function setActiveStampKind(kind: StampKind): void {
  activeKind = kind
}

export function getActiveStampKind(): StampKind {
  return activeKind
}

export interface StampPlacementOptions {
  scale?: number
}

/** Place a stamp centered at `center` (world coords), sized from the catalog. */
export function placeStampAt(
  kind: StampKind,
  center: Vec2,
  ctx: ToolContext,
  options: StampPlacementOptions = {},
): StampShape {
  const size = stampDefaultSize(kind)
  const scale = options.scale ?? 1
  const w = size.w * scale
  const h = size.h * scale
  const shape = createStamp(kind, center.x - w / 2, center.y - h / 2, ctx.getStyle(), w, h)
  ctx.replaceShapes([...ctx.getShapes(), shape], { select: [shape.id], history: true })
  return shape
}

/** Stamp tool: click the canvas to place the currently selected stamp kind. */
export const stampTool: ToolController = {
  id: 'stamp',
  cursor: 'copy',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
    placeStampAt(activeKind, world, ctx)
  },

  onPointerMove(_evt: PointerEvt, _ctx: ToolContext): void {
    // Placement is click-based.
  },

  onPointerUp(_evt: PointerEvt, _ctx: ToolContext): void {
    // Nothing to finalize.
  },

  onPointerCancel(_evt: PointerEvt, _ctx: ToolContext): void {
    // Nothing to cancel.
  },
}