import type { Camera, ToolId, Viewport } from '../../types/document'
import type { Shape } from '../../types/shapes'
import type { MutableTransient } from '../../types/tools'
import { boundsToScreen } from '../../lib/transform'
import { unionBoundsMany } from '../../lib/geometry'
import { bboxOf } from '../shapes/shapeGeometry'
import { computeHandles, HANDLE_SIZE } from '../algorithms/transformHandles'
import type { Theme } from '../themes/themeTypes'

export interface OverlayOptions {
  ctx: CanvasRenderingContext2D
  theme: Theme
  camera: Camera
  viewport: Viewport
  shapes: Shape[]
  selectedIds: string[]
  transient: MutableTransient
  tool: ToolId
}

function drawScreenRect(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
): void {
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
}

/** Draw all interaction chrome on top of the scene (selection, handles, marquee…). */
export function drawOverlay(opts: OverlayOptions): void {
  const { ctx, theme, camera, viewport, shapes, selectedIds, transient, tool } = opts
  const dpr = viewport.dpr
  const selected = new Set(selectedIds)

  ctx.save()

  if (transient.editingText) {
    const b = bboxOf(transient.editingText.shape)
    const screen = boundsToScreen(b, camera)
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1
    ctx.setLineDash([4, 3])
    drawScreenRect(ctx, screen)
    ctx.setLineDash([])
    ctx.restore()
  }

  if (transient.snapPoint) {
    const p = {
      x: (transient.snapPoint.x - camera.x) * camera.zoom,
      y: (transient.snapPoint.y - camera.y) * camera.zoom,
    }
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.strokeStyle = theme.snapIndicator
    ctx.fillStyle = theme.snapIndicator
    ctx.lineWidth = 1.5
    const r = 5
    ctx.beginPath()
    ctx.moveTo(p.x, p.y - r)
    ctx.lineTo(p.x + r, p.y)
    ctx.lineTo(p.x, p.y + r)
    ctx.lineTo(p.x - r, p.y)
    ctx.closePath()
    ctx.stroke()
    ctx.restore()
  }

  if (transient.mode === 'marquee' && transient.marquee) {
    const m = transient.marquee
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = theme.accent
    ctx.globalAlpha = 0.08
    ctx.fillRect(m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0)
    ctx.globalAlpha = 1
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.strokeRect(m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0)
    ctx.setLineDash([])
    ctx.restore()
  }

  if (transient.mode === 'lasso' && transient.lassoPts && transient.lassoPts.length > 2) {
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.beginPath()
    const pts = transient.lassoPts
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y)
    ctx.closePath()
    ctx.fillStyle = theme.accent
    ctx.globalAlpha = 0.08
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1.5
    ctx.setLineDash([6, 4])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  }

  // Selection outline + transform handles (idle select tool only).
  if (tool === 'select' && transient.mode === 'idle' && selected.size > 0) {
    const boundsList = shapes.filter((s) => selected.has(s.id)).map((s) => bboxOf(s))
    const worldBounds = unionBoundsMany(boundsList)
    if (worldBounds) {
      const screen = boundsToScreen(worldBounds, camera)
      ctx.save()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.strokeStyle = theme.selection
      ctx.lineWidth = 1.5 / Math.min(1, camera.zoom)
      ctx.setLineDash([6, 4])
      drawScreenRect(ctx, screen)
      ctx.setLineDash([])

      const handles = computeHandles(worldBounds, camera)
      const handleIds = Object.keys(handles) as (keyof typeof handles)[]
      for (const handleId of handleIds) {
        const pos = handles[handleId]
        const isHovered = transient.hoveredHandle === handleId
        if (handleId === 'rotate') {
          ctx.strokeStyle = theme.selection
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(pos.x, pos.y, HANDLE_SIZE / 2, 0, Math.PI * 2)
          ctx.stroke()
          ctx.fillStyle = isHovered ? theme.selection : theme.handleFill
          ctx.fill()
        } else {
          ctx.fillStyle = isHovered ? theme.selection : theme.handleFill
          ctx.strokeStyle = theme.handleStroke
          ctx.lineWidth = 1.5
          ctx.fillRect(pos.x - HANDLE_SIZE / 2, pos.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE)
          ctx.strokeRect(pos.x - HANDLE_SIZE / 2, pos.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE)
        }
      }
      ctx.restore()
    }
  }

  // Subtle hover outline over the shape under the cursor.
  if (
    transient.hoveredShapeId &&
    !selected.has(transient.hoveredShapeId) &&
    transient.mode === 'idle'
  ) {
    const hovered = shapes.find((s) => s.id === transient.hoveredShapeId)
    if (hovered) {
      const b = boundsToScreen(bboxOf(hovered), camera)
      ctx.save()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.strokeStyle = theme.uiBorderStrong
      ctx.lineWidth = 1
      drawScreenRect(ctx, b)
      ctx.restore()
    }
  }

  ctx.restore()
}