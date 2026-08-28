import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { Vec2 } from '../../types/common'
import type { ArrowShape, Binding } from '../../types/shapes'
import { createArrow } from '../shapes/shapeFactories'
import { findSnapPoint, bindingFromSnap, type SnapResult } from '../algorithms/magneticSnap'
import { replaceByIds } from './toolTypes'
import { TAU } from '../../lib/math'

const SNAP_ANGLE = TAU / 8

function constrainAngle(start: Vec2, current: Vec2): Vec2 {
  const dx = current.x - start.x
  const dy = current.y - start.y
  const len = Math.hypot(dx, dy)
  if (len < 1e-6) return current
  const angle = Math.round(Math.atan2(dy, dx) / SNAP_ANGLE) * SNAP_ANGLE
  return { x: start.x + Math.cos(angle) * len, y: start.y + Math.sin(angle) * len }
}

interface ArrowSession {
  start: Vec2
  end: Vec2
  startBinding?: Binding
}

function makePreviewShape(ctx: ToolContext, session: ArrowSession, endWorld: Vec2): ArrowShape {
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
  return createArrow(session.start, end, ctx.getStyle(), bindings)
}

export const arrowTool: ToolController = {
  id: 'arrow',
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
    const session: ArrowSession = { start: world, end: world, startBinding }
    t.session = session
    t.preview = { shapes: replaceByIds(ctx.getShapes(), [makePreviewShape(ctx, session, world)]), select: [] }
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    if (t.mode !== 'draw' || !t.session) return
    const current = ctx.screenToWorld({ x: evt.x, y: evt.y })
    const end = evt.shift ? constrainAngle(t.session.start, current) : current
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