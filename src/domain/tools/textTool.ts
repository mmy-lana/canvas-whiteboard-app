import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { TextShape } from '../../types/shapes'
import { createText } from '../shapes/shapeFactories'

export const TEXT_FONT_SIZE = 18

/**
 * Text tool: clicking the canvas creates a draft TextShape in the transient
 * editor overlay. The overlay commits (or discards) the shape on blur/Enter.
 */
export const textTool: ToolController = {
  id: 'text',
  cursor: 'text',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const draft: TextShape = createText(world.x, world.y, '', ctx.getStyle(), ctx.getStyle().fontSize ?? TEXT_FONT_SIZE)
    ctx.transient.editingText = { shape: draft, value: '' }
    ctx.requestRender()
  },

  onPointerMove(_evt: PointerEvt, _ctx: ToolContext): void {
    // No transient preview for text placement.
  },

  onPointerUp(_evt: PointerEvt, _ctx: ToolContext): void {
    // Commit happens via the TextEditorOverlay when editing finishes.
  },

  onPointerCancel(_evt: PointerEvt, ctx: ToolContext): void {
    ctx.transient.editingText = null
    ctx.requestRender()
  },
}