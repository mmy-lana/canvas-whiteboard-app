import type { PointerEvt, ToolContext, ToolController } from '../../types/tools'
import type { Bounds, HandleId, Vec2 } from '../../types/common'
import type { Shape } from '../../types/shapes'
import { isBboxShape } from '../../lib/classify'
import { hitShapeAtPoint } from '../algorithms/hitTest'
import { computeHandles, hitHandle, adjustBounds } from '../algorithms/transformHandles'
import { selectShapesInRect } from '../algorithms/lasso'
import { rebindConnectors } from '../algorithms/magneticSnap'
import { unionBoundsMany, rectCenter, rotatePoint } from '../../lib/geometry'
import { bboxOf, centerOf, translateShape, scaleShape, orbitShape } from '../shapes/shapeGeometry'
import { toggleInArray } from '../../lib/set'
import { normalizeAngle } from '../../lib/math'
import { replaceByIds } from './toolTypes'

export const SELECT_TOLERANCE = 6
const MIN_RESIZE = 4

function selectionBounds(ctx: ToolContext): Bounds | null {
  const state = ctx.getState()
  const bounds = state.shapes.filter((s) => state.selectedIds.includes(s.id)).map((s) => bboxOf(s))
  return unionBoundsMany(bounds)
}

function selectionShapes(ctx: ToolContext): Shape[] {
  const state = ctx.getState()
  const ids = new Set(state.selectedIds)
  return state.shapes.filter((s) => ids.has(s.id))
}

function startMove(ctx: ToolContext, ids: string[]): void {
  const t = ctx.transient
  const shapes = ctx.getShapes()
  const idsSet = new Set(ids)
  const targetShapes = shapes.filter((s) => idsSet.has(s.id)).map((s) => structuredClone(s))
  t.mode = 'move'
  t.dragStartShapes = targetShapes
  t.dragStartBounds = unionBoundsMany(targetShapes.map((s) => bboxOf(s)))
  t.startWorld = ctx.screenToWorld({ x: t.dragStartPointer?.x ?? 0, y: t.dragStartPointer?.y ?? 0 })
}

function startResize(ctx: ToolContext, bounds: Bounds, handle: HandleId): void {
  const t = ctx.transient
  t.mode = 'resize'
  t.handle = handle
  t.dragStartBounds = bounds
  t.dragStartShapes = selectionShapes(ctx).map((s) => structuredClone(s))
  t.startWorld = ctx.screenToWorld({ x: t.dragStartPointer?.x ?? 0, y: t.dragStartPointer?.y ?? 0 })
}

function startRotate(ctx: ToolContext, bounds: Bounds): void {
  const t = ctx.transient
  t.mode = 'rotate'
  t.handle = 'rotate'
  t.dragStartBounds = bounds
  t.dragStartShapes = selectionShapes(ctx).map((s) => structuredClone(s))
  t.startWorld = ctx.screenToWorld({ x: t.dragStartPointer?.x ?? 0, y: t.dragStartPointer?.y ?? 0 })
}

function scaleByBounds(shapes: Shape[], oldBounds: Bounds, newBounds: Bounds): Shape[] {
  const ratioX = oldBounds.w > 0 ? newBounds.w / oldBounds.w : 1
  const ratioY = oldBounds.h > 0 ? newBounds.h / oldBounds.h : 1
  return shapes.map((s) => {
    const c = centerOf(s)
    const fx = oldBounds.w > 0 ? (c.x - oldBounds.x) / oldBounds.w : 0
    const fy = oldBounds.h > 0 ? (c.y - oldBounds.y) / oldBounds.h : 0
    const target = { x: newBounds.x + fx * newBounds.w, y: newBounds.y + fy * newBounds.h }
    const scaled = scaleShape(s, ratioX, ratioY)
    const newCenter = centerOf(scaled)
    return translateShape(scaled, target.x - newCenter.x, target.y - newCenter.y)
  })
}

function resizePreview(ctx: ToolContext, world: Vec2): Shape[] {
  const t = ctx.transient
  if (!t.dragStartBounds || !t.handle) return ctx.getShapes()
  const handle = t.handle
  if (handle === 'rotate') return ctx.getShapes()

  const shapes = t.dragStartShapes ?? []
  if (shapes.length === 1) {
    const shape = shapes[0]
    if (isBboxShape(shape)) {
      if (shape.rotation !== 0) {
        const local: Bounds = { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
        const center = rectCenter(local)
        const localPointer = rotatePoint(world, center, -shape.rotation)
        const localBounds = adjustBounds(local, handle, localPointer)
        const resized: Shape = {
          ...shape,
          x: localBounds.x,
          y: localBounds.y,
          w: Math.max(MIN_RESIZE, localBounds.w),
          h: Math.max(MIN_RESIZE, localBounds.h),
        }
        return [resized]
      }
      const b = bboxOf(shape)
      const nb = adjustBounds(b, handle, world)
      const resized: Shape = {
        ...shape,
        x: nb.x,
        y: nb.y,
        w: Math.max(MIN_RESIZE, nb.w),
        h: Math.max(MIN_RESIZE, nb.h),
      }
      return [resized]
    }
  }

  const nb = adjustBounds(t.dragStartBounds, handle, world)
  return scaleByBounds(shapes, t.dragStartBounds, nb)
}

export const selectTool: ToolController = {
  id: 'select',
  cursor: 'default',

  onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
    const state = ctx.getState()
    const screenPt: Vec2 = { x: evt.x, y: evt.y }
    const world = ctx.screenToWorld(screenPt)
    const t = ctx.transient
    t.dragStartPointer = screenPt

    // 1. Transform handles on the current selection.
    if (state.selectedIds.length > 0) {
      const bounds = selectionBounds(ctx)
      if (bounds) {
        const handles = computeHandles(bounds, ctx.getCamera())
        const hit = hitHandle(handles, screenPt)
        if (hit === 'rotate') {
          startRotate(ctx, bounds)
          ctx.requestRender()
          return
        }
        if (hit) {
          startResize(ctx, bounds, hit)
          ctx.requestRender()
          return
        }
      }
    }

    // 2. Shape under the pointer.
    const hit = hitShapeAtPoint(state.shapes, world, SELECT_TOLERANCE)
    if (hit) {
      const selected = new Set(state.selectedIds)
      let ids: string[]
      if (evt.shift) {
        ids = toggleInArray(state.selectedIds, hit.shape.id)
      } else if (selected.has(hit.shape.id)) {
        ids = [...state.selectedIds]
      } else {
        ids = [hit.shape.id]
      }
      ctx.dispatch({ type: 'SELECT', ids })
      if (ids.includes(hit.shape.id)) {
        startMove(ctx, ids)
      }
      ctx.requestRender()
      return
    }

    // 3. Empty space → marquee (keeps current selection when Shift is held).
    if (!evt.shift) {
      ctx.dispatch({ type: 'SELECT', ids: [] })
    }
    t.mode = 'marquee'
    t.marquee = { x0: evt.x, y0: evt.y, x1: evt.x, y1: evt.y }
    ctx.requestRender()
  },

  onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    switch (t.mode) {
      case 'move': {
        const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
        const start = t.startWorld ?? world
        const dx = world.x - start.x
        const dy = world.y - start.y
        const moved = (t.dragStartShapes ?? []).map((s) => translateShape(s, dx, dy))
        const previewShapes = replaceByIds(ctx.getShapes(), moved)
        t.preview = {
          shapes: rebindConnectors(previewShapes),
          select: moved.map((s) => s.id),
        }
        t.currentWorld = world
        ctx.requestRender()
        break
      }
      case 'resize': {
        const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
        const resized = resizePreview(ctx, world)
        const previewShapes = replaceByIds(ctx.getShapes(), resized)
        t.preview = {
          shapes: rebindConnectors(previewShapes),
          select: resized.map((s) => s.id),
        }
        t.currentWorld = world
        ctx.requestRender()
        break
      }
      case 'rotate': {
        const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
        const center = t.dragStartBounds ? rectCenter(t.dragStartBounds) : world
        const startAngle = t.startWorld ? Math.atan2(t.startWorld.y - center.y, t.startWorld.x - center.x) : 0
        const currentAngle = Math.atan2(world.y - center.y, world.x - center.x)
        const delta = normalizeAngle(currentAngle - startAngle)
        const rotated = (t.dragStartShapes ?? []).map((s) => orbitShape(s, center, delta))
        const previewShapes = replaceByIds(ctx.getShapes(), rotated)
        t.preview = {
          shapes: rebindConnectors(previewShapes),
          select: rotated.map((s) => s.id),
        }
        t.currentWorld = world
        ctx.requestRender()
        break
      }
      case 'marquee': {
        if (t.marquee) {
          t.marquee = { ...t.marquee, x1: evt.x, y1: evt.y }
          ctx.requestRender()
        }
        break
      }
      default: {
        // Hover feedback (no button pressed).
        if (evt.buttons === 0) {
          updateHover(ctx, evt)
        }
      }
    }
  },

  onPointerUp(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    switch (t.mode) {
      case 'move':
      case 'resize':
      case 'rotate': {
        if (t.preview && t.preview.shapes.length > 0) {
          ctx.replaceShapes(t.preview.shapes, { select: t.preview.select, history: true })
        }
        break
      }
      case 'marquee': {
        if (t.marquee) {
          const additive = new Set(ctx.getState().selectedIds)
          const ids = selectShapesInRect(ctx.getShapes(), t.marquee, ctx.getCamera(), additive)
          ctx.dispatch({ type: 'SELECT', ids })
        }
        break
      }
    }
    t.mode = 'idle'
    t.preview = null
    t.startWorld = null
    t.currentWorld = null
    t.dragStartPointer = null
    t.dragStartShapes = null
    t.dragStartBounds = null
    t.handle = null
    t.marquee = null
    t.snapPoint = null
    ctx.requestRender()
  },

  onPointerCancel(_evt: PointerEvt, ctx: ToolContext): void {
    const t = ctx.transient
    t.mode = 'idle'
    t.preview = null
    t.startWorld = null
    t.currentWorld = null
    t.dragStartPointer = null
    t.dragStartShapes = null
    t.dragStartBounds = null
    t.handle = null
    t.marquee = null
    t.snapPoint = null
    ctx.requestRender()
  },
}

function updateHover(ctx: ToolContext, evt: PointerEvt): void {
  const t = ctx.transient
  const state = ctx.getState()
  const world = ctx.screenToWorld({ x: evt.x, y: evt.y })

  // Handle hover first.
  t.hoveredHandle = null
  if (state.selectedIds.length > 0) {
    const bounds = selectionBounds(ctx)
    if (bounds) {
      const handles = computeHandles(bounds, ctx.getCamera())
      t.hoveredHandle = hitHandle(handles, { x: evt.x, y: evt.y })
    }
  }

  const hit = hitShapeAtPoint(state.shapes, world, SELECT_TOLERANCE)
  t.hoveredShapeId = hit ? hit.shape.id : null
  ctx.requestRender()
}