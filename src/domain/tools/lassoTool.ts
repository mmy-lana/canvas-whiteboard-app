import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import { selectShapesInPolygon } from '../algorithms/lasso'

export const lassoTool: ToolController = {
  id: 'lasso',
  cursor: 'crosshair',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'lasso'
    t.lassoPts = [{ x: evt.x, y: evt.y }]
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'lasso' || !t.lassoPts) return
    const pts = t.lassoPts
    const last = pts[pts.length - 1]
    if (Math.hypot(evt.x - last.x, evt.y - last.y) < 3) return
    pts.push({ x: evt.x, y: evt.y })
    ctx.requestRender()
  },

  onPointerUp(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'lasso' || !t.lassoPts) return
    const polygon = [...t.lassoPts]
    const additive = new Set(ctx.getState().selectedIds)
    const ids = selectShapesInPolygon(ctx.getShapes(), polygon, ctx.getCamera(), additive)
    ctx.dispatch({ type: 'SELECT', ids })
    t.mode = 'idle'
    t.lassoPts = null
    ctx.requestRender()
  },

  onPointerCancel(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'idle'
    t.lassoPts = null
    ctx.requestRender()
  },
}