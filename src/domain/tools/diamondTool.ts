import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { Vec2 } from '../../types/common'
import { createDiamond } from '../shapes/shapeFactories'
import { replaceByIds } from './toolTypes'

function squareEnd(start: Vec2, current: Vec2): Vec2 {
  const dx = current.x - start.x
  const dy = current.y - start.y
  const size = Math.max(Math.abs(dx), Math.abs(dy))
  return {
    x: start.x + (dx === 0 ? 0 : Math.sign(dx)) * size,
    y: start.y + (dy === 0 ? 0 : Math.sign(dy)) * size,
  }
}

export const diamondTool: ToolController = {
  id: 'diamond',
  cursor: 'crosshair',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const t = ctx.transient
    t.mode = 'draw'
    t.startWorld = world
    t.currentWorld = world
    t.preview = { shapes: replaceByIds(ctx.getShapes(), [createDiamond(world, world, ctx.getStyle())]), select: [] }
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw' || !t.startWorld) return
    const current = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const end = evt.shift ? squareEnd(t.startWorld, current) : current
    t.currentWorld = end
    t.preview = {
      shapes: replaceByIds(ctx.getShapes(), [createDiamond(t.startWorld, end, ctx.getStyle())]),
      select: [],
    }
    ctx.requestRender()
  },

  onPointerUp(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw' || !t.startWorld || !t.currentWorld) return
    const shape = createDiamond(t.startWorld, t.currentWorld, ctx.getStyle())
    const tiny = shape.w < 2 && shape.h < 2
    t.mode = 'idle'
    t.preview = null
    t.startWorld = null
    t.currentWorld = null
    if (!tiny) {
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