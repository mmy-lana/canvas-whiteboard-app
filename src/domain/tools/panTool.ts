import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'

/** Spacebar+drag / two-finger pan. Pans the camera by screen delta / zoom. */
export const panTool: ToolController = {
  id: 'pan',
  cursor: 'grab',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'pan'
    t.dragStartPointer = { x: evt.x, y: evt.y }
    t.currentWorld = ctx.screenToWorld({ x: evt.x, y: evt.y })
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'pan' || !t.dragStartPointer) return
    const dx = evt.x - t.dragStartPointer.x
    const dy = evt.y - t.dragStartPointer.y
    const zoom = ctx.getCamera().zoom
    if (dx !== 0 || dy !== 0) {
      ctx.dispatch({ type: 'PAN_BY', dx: -dx / zoom, dy: -dy / zoom })
      t.dragStartPointer = { x: evt.x, y: evt.y }
    }
  },

  onPointerUp(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'idle'
    t.dragStartPointer = null
    t.currentWorld = null
  },

  onPointerCancel(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'idle'
    t.dragStartPointer = null
    t.currentWorld = null
  },
}