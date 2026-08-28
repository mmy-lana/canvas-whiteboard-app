import type { Shape } from '../../types/shapes'
import type { Theme } from '../themes/themeTypes'
import { centerOf } from './shapeGeometry'
import { textFont, wrapLines } from './textLayout'
import { drawStamp } from '../stamps/stampRenderers'
import { formatDistance } from '../../lib/format'
import { distance } from '../../lib/math'
import { arrowHeadPolygons } from './shapeGeometry'

function applyStroke(ctx: CanvasRenderingContext2D, shape: Shape): void {
  ctx.strokeStyle = shape.style.stroke
  ctx.lineWidth = Math.max(0.5, shape.style.strokeWidth)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash(shape.style.dash === 'dashed' ? [10, 8] : [])
}

function strokeAndMaybeFill(ctx: CanvasRenderingContext2D, shape: Shape): void {
  const hasFill = shape.style.fill !== 'none' && shape.style.fill !== ''
  if (hasFill) {
    ctx.fillStyle = shape.style.fill
    ctx.fill()
  }
  ctx.stroke()
}

function drawFreehand(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'freehand' }>): void {
  applyStroke(ctx, shape)
  const pts = shape.points
  if (pts.length === 0) return
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y)
  ctx.stroke()
}

function drawLine(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'line' }>): void {
  applyStroke(ctx, shape)
  ctx.beginPath()
  ctx.moveTo(shape.points[0].x, shape.points[0].y)
  ctx.lineTo(shape.points[1].x, shape.points[1].y)
  ctx.stroke()
}

function drawArrow(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'arrow' }>): void {
  applyStroke(ctx, shape)
  ctx.beginPath()
  ctx.moveTo(shape.points[0].x, shape.points[0].y)
  ctx.lineTo(shape.points[1].x, shape.points[1].y)
  ctx.stroke()
  const polys = arrowHeadPolygons(shape)
  for (const poly of polys) {
    ctx.beginPath()
    ctx.moveTo(poly[0].x, poly[0].y)
    for (let i = 1; i < poly.length; i += 1) ctx.lineTo(poly[i].x, poly[i].y)
    ctx.closePath()
    ctx.fillStyle = shape.style.stroke
    ctx.fill()
  }
}

function drawRect(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'rect' }>): void {
  applyStroke(ctx, shape)
  ctx.beginPath()
  ctx.rect(shape.x, shape.y, shape.w, shape.h)
  strokeAndMaybeFill(ctx, shape)
}

function drawEllipse(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'ellipse' }>): void {
  applyStroke(ctx, shape)
  ctx.beginPath()
  ctx.ellipse(shape.x + shape.w / 2, shape.y + shape.h / 2, shape.w / 2, shape.h / 2, 0, 0, Math.PI * 2)
  strokeAndMaybeFill(ctx, shape)
}

function drawDiamond(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'diamond' }>): void {
  applyStroke(ctx, shape)
  const cx = shape.x + shape.w / 2
  const cy = shape.y + shape.h / 2
  ctx.beginPath()
  ctx.moveTo(cx, shape.y)
  ctx.lineTo(shape.x + shape.w, cy)
  ctx.lineTo(cx, shape.y + shape.h)
  ctx.lineTo(shape.x, cy)
  ctx.closePath()
  strokeAndMaybeFill(ctx, shape)
}

function drawText(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'text' }>): void {
  ctx.font = textFont(shape.fontSize)
  ctx.fillStyle = shape.style.stroke
  ctx.textBaseline = 'top'
  const lines = wrapLines(ctx, shape.text, shape.w, shape.fontSize)
  const lh = shape.fontSize * 1.25
  lines.forEach((line, i) => {
    ctx.fillText(line, shape.x, shape.y + i * lh)
  })
}

function drawDimension(ctx: CanvasRenderingContext2D, shape: Extract<Shape, { type: 'dimension' }>): void {
  const [a, b] = shape.points
  const dist = distance(a, b)
  if (dist < 1) return
  const dir = { x: (b.x - a.x) / dist, y: (b.y - a.y) / dist }
  const n = { x: -dir.y, y: dir.x }
  const offset = 16
  const ext = 10
  const aOff = { x: a.x + n.x * offset, y: a.y + n.y * offset }
  const bOff = { x: b.x + n.x * offset, y: b.y + n.y * offset }

  applyStroke(ctx, shape)
  ctx.setLineDash([])
  ctx.lineWidth = Math.max(0.5, shape.style.strokeWidth * 0.8)

  // Extension ticks at the measured anchors.
  ctx.beginPath()
  ctx.moveTo(a.x - n.x * ext, a.y - n.y * ext)
  ctx.lineTo(a.x + n.x * ext, a.y + n.y * ext)
  ctx.moveTo(b.x - n.x * ext, b.y - n.y * ext)
  ctx.lineTo(b.x + n.x * ext, b.y + n.y * ext)
  ctx.stroke()

  // Main dimension line with arrowheads at both ends.
  ctx.beginPath()
  ctx.moveTo(aOff.x, aOff.y)
  ctx.lineTo(bOff.x, bOff.y)
  ctx.stroke()
  const headSize = 8 + shape.style.strokeWidth
  for (const [tip, toward] of [
    [aOff, bOff],
    [bOff, aOff],
  ] as const) {
    const d = { x: toward.x - tip.x, y: toward.y - tip.y }
    const l = Math.hypot(d.x, d.y) || 1
    const u = { x: d.x / l, y: d.y / l }
    const hn = { x: -u.y, y: u.x }
    const base = { x: tip.x + u.x * headSize, y: tip.y + u.y * headSize }
    ctx.beginPath()
    ctx.moveTo(tip.x, tip.y)
    ctx.lineTo(base.x + hn.x * headSize * 0.5, base.y + hn.y * headSize * 0.5)
    ctx.lineTo(base.x - hn.x * headSize * 0.5, base.y - hn.y * headSize * 0.5)
    ctx.closePath()
    ctx.fillStyle = shape.style.stroke
    ctx.fill()
  }

  // Centered label above the line.
  const mid = { x: (aOff.x + bOff.x) / 2, y: (aOff.y + bOff.y) / 2 }
  const label = formatDistance(dist)
  ctx.font = textFont(12)
  ctx.fillStyle = shape.style.stroke
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  const pad = 4
  const labelPos = { x: mid.x + n.x * (pad + 10), y: mid.y + n.y * (pad + 10) }
  ctx.fillText(label, labelPos.x, labelPos.y)
  ctx.textAlign = 'left'
}

/** Draw a shape in world coordinates. Rotation is applied about its center. */
export function drawShape(ctx: CanvasRenderingContext2D, shape: Shape, theme: Theme): void {
  ctx.save()
  ctx.globalAlpha = shape.style.opacity
  const center = centerOf(shape)
  if (shape.rotation !== 0) {
    ctx.translate(center.x, center.y)
    ctx.rotate(shape.rotation)
    ctx.translate(-center.x, -center.y)
  }
  switch (shape.type) {
    case 'freehand':
      drawFreehand(ctx, shape)
      break
    case 'line':
      drawLine(ctx, shape)
      break
    case 'arrow':
      drawArrow(ctx, shape)
      break
    case 'rect':
      drawRect(ctx, shape)
      break
    case 'ellipse':
      drawEllipse(ctx, shape)
      break
    case 'diamond':
      drawDiamond(ctx, shape)
      break
    case 'text':
      drawText(ctx, shape)
      break
    case 'dimension':
      drawDimension(ctx, shape)
      break
    case 'stamp':
      drawStamp(ctx, shape, theme)
      break
  }
  ctx.restore()
}

/** Outline a shape's bbox in a given color (used by hover/frame highlights). */
export function drawShapeBounds(ctx: CanvasRenderingContext2D, shape: Shape, color: string): void {
  const b = (() => {
    switch (shape.type) {
      case 'rect':
      case 'ellipse':
      case 'diamond':
      case 'text':
      case 'stamp':
        return { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
      default:
        return null
    }
  })()
  if (!b) return
  const center = centerOf(shape)
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.setLineDash([4, 4])
  ctx.translate(center.x, center.y)
  ctx.rotate(shape.rotation)
  ctx.translate(-center.x, -center.y)
  ctx.strokeRect(b.x, b.y, b.w, b.h)
  ctx.restore()
}