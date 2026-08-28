import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { Shape } from '../../types/shapes'
import { createFreehand } from '../shapes/shapeFactories'
import { recognizeDoodle } from '../algorithms/doodleRecognition'
import { replaceByIds } from './toolTypes'

export const brushTool: ToolController = {
  id: 'brush',
  cursor: 'crosshair',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const t = ctx.transient
    t.mode = 'draw'
    t.startWorld = world
    t.currentWorld = world
    t.freehandPts = [world]
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw') return
    const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const pts = t.freehandPts ?? []
    const last = pts[pts.length - 1]
    if (last && Math.hypot(world.x - last.x, world.y - last.y) < 1.5) return
    pts.push(world)
    t.currentWorld = world
    const shape = createFreehand(pts, ctx.getStyle())
    t.preview = { shapes: replaceByIds(ctx.getShapes(), [shape]), select: [] }
    ctx.requestRender()
  },

  onPointerUp(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw') return
    const pts = t.freehandPts ?? []
    t.mode = 'idle'
    t.preview = null
    t.freehandPts = null
    t.startWorld = null
    t.currentWorld = null

    let shape: Shape | null = null
    if (ctx.getState().autoSnap) {
      const result = recognizeDoodle(pts, ctx.getStyle())
      shape = result.shape
    }
    if (!shape && pts.length >= 2) {
      shape = createFreehand(pts, ctx.getStyle())
    }
    if (shape) {
      ctx.replaceShapes([...ctx.getShapes(), shape], { select: [shape.id], history: true })
    }
    ctx.requestRender()
  },

  onPointerCancel(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'idle'
    t.preview = null
    t.freehandPts = null
    t.startWorld = null
    t.currentWorld = null
    ctx.requestRender()
  },
}