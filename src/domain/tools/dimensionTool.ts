import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { Vec2 } from '../../types/common'
import type { DimensionShape, Binding } from '../../types/shapes'
import { createDimension } from '../shapes/shapeFactories'
import { findSnapPoint, bindingFromSnap, type SnapResult } from '../algorithms/magneticSnap'
import { replaceByIds } from './toolTypes'

interface DimensionSession {
  start: Vec2
  end: Vec2
  startBinding?: Binding
}

function makePreviewShape(ctx: ToolContext, session: DimensionSession, endWorld: Vec2): DimensionShape {
  const snapEnabled = ctx.getState().snapEnabled
  let end = endWorld
  let endBinding: Binding | undefined
  let snap: SnapResult | null = null
  if (snapEnabled) {
    snap = findSnapPoint(ctx.getShapes(), endWorld, ctx.getCamera())
    if (snap) {
      end = snap.point
      endBinding = bindingFromSnap(snap)
    }
  }
  ctx.transient.snapPoint = snap ? snap.point : null
  const bindings =
    session.startBinding || endBinding
      ? {
          ...(session.startBinding ? { start: session.startBinding } : {}),
          ...(endBinding ? { end: endBinding } : {}),
        }
      : undefined
  session.end = end
  return createDimension(session.start, end, ctx.getStyle(), bindings)
}

export const dimensionTool: ToolController = {
  id: 'dimension',
  cursor: 'crosshair',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const t = ctx.transient
    t.mode = 'draw'
    t.startWorld = world
    t.currentWorld = world
    let startBinding: Binding | undefined
    if (ctx.getState().snapEnabled) {
      const snap = findSnapPoint(ctx.getShapes(), world, ctx.getCamera())
      if (snap) startBinding = bindingFromSnap(snap)
    }
    t.session = { start: world, end: world, startBinding }
    t.preview = {
      shapes: replaceByIds(ctx.getShapes(), [makePreviewShape(ctx, t.session, world)]),
      select: [],
    }
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw' || !t.session) return
    const end = ctx.screenToWorld({ x: evt.x, y: evt.y })
    t.currentWorld = end
    t.preview = { shapes: replaceByIds(ctx.getShapes(), [makePreviewShape(ctx, t.session, end)]), select: [] }
    ctx.requestRender()
  },

  onPointerUp(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw' || !t.session) return
    const session = t.session
    const shape = makePreviewShape(ctx, session, t.currentWorld ?? session.end)
    const samePoint = Math.hypot(shape.points[1].x - shape.points[0].x, shape.points[1].y - shape.points[0].y) < 1
    t.mode = 'idle'
    t.preview = null
    t.startWorld = null
    t.currentWorld = null
    t.session = null
    t.snapPoint = null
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
    t.session = null
    t.snapPoint = null
    ctx.requestRender()
  },
}