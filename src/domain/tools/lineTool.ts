import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { Vec2 } from '../../types/common'
import { createLine } from '../shapes/shapeFactories'
import { TAU } from '../../lib/math'
import { replaceByIds } from './toolTypes'

const SNAP_ANGLE = TAU / 8

function constrainAngle(start: Vec2, current: Vec2): Vec2 {
  const dx = current.x - start.x
  const dy = current.y - start.y
  const len = Math.hypot(dx, dy)
  if (len < 1e-6) return current
  const angle = Math.round(Math.atan2(dy, dx) / SNAP_ANGLE) * SNAP_ANGLE
  return { x: start.x + Math.cos(angle) * len, y: start.y + Math.sin(angle) * len }
}

export const lineTool: ToolController = {
  id: 'line',
  cursor: 'crosshair',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const t = ctx.transient
    t.mode = 'draw'
    t.startWorld = world
    t.currentWorld = world
    t.preview = { shapes: replaceByIds(ctx.getShapes(), [createLine(world, world, ctx.getStyle())]), select: [] }
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw' || !t.startWorld) return
    const current = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const end = evt.shift ? constrainAngle(t.startWorld, current) : current
    t.currentWorld = end
    t.preview = {
      shapes: replaceByIds(ctx.getShapes(), [createLine(t.startWorld, end, ctx.getStyle())]),
      select: [],
    }
    ctx.requestRender()
  },

  onPointerUp(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw' || !t.startWorld || !t.currentWorld) return
    const shape = createLine(t.startWorld, t.currentWorld, ctx.getStyle())
    const samePoint = Math.hypot(shape.points[1].x - shape.points[0].x, shape.points[1].y - shape.points[0].y) < 1
    t.mode = 'idle'
    t.preview = null
    t.startWorld = null
    t.currentWorld = null
    if (!samePoint) {
      ctx.replaceShapes([...ctx.getShapes(), shape], { select: [shape.id], history: true })
    }
    ctx.requestRender()
  },

  onPointerCancel(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'idle'
    t.preview = null
    t.startWorld = null
    t.currentWorld = null
    ctx.requestRender()
  },
}