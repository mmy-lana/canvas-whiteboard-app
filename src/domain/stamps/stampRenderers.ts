import type { StampShape } from '../../types/shapes'
import type { Theme } from '../themes/themeTypes'

interface StampPaint {
  stroke: string
  fill: string
  accent: string
}

function paintOf(shape: StampShape, theme: Theme): StampPaint {
  return {
    stroke: shape.style.stroke,
    fill: theme.canvasBg,
    accent: theme.accent,
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawDatabase(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  const rx = w / 2
  const topY = y + h * 0.18
  const bottomY = y + h * 0.82
  ctx.beginPath()
  ctx.moveTo(x, topY)
  ctx.lineTo(x, bottomY)
  ctx.bezierCurveTo(x, bottomY + h * 0.12, x + w, bottomY + h * 0.12, x + w, bottomY)
  ctx.lineTo(x + w, topY)
  ctx.bezierCurveTo(x + w, topY - h * 0.12, x, topY - h * 0.12, x, topY)
  ctx.closePath()
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(x + rx, topY, rx, h * 0.12, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(x + rx, bottomY, rx, h * 0.12, 0, 0, Math.PI * 2)
  ctx.stroke()
}

function drawServer(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  const rows = 3
  const gap = h * 0.12
  const rowH = (h - gap * (rows + 1)) / rows
  for (let i = 0; i < rows; i += 1) {
    const ry = y + gap + i * (rowH + gap)
    roundRect(ctx, x, ry, w, rowH, 3)
    ctx.fillStyle = paint.fill
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x + w * 0.86, ry + rowH / 2, 2.5, 0, Math.PI * 2)
    ctx.fillStyle = paint.accent
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x + w * 0.08, ry + rowH / 2)
    ctx.lineTo(x + w * 0.24, ry + rowH / 2)
    ctx.stroke()
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  const cx = x + w / 2
  const cy = y + h * 0.56
  ctx.beginPath()
  ctx.arc(cx - w * 0.2, cy, h * 0.16, Math.PI * 0.4, Math.PI * 1.5)
  ctx.arc(cx - w * 0.04, cy - h * 0.2, h * 0.2, Math.PI * 1.1, Math.PI * 1.9)
  ctx.arc(cx + w * 0.16, cy - h * 0.12, h * 0.18, Math.PI * 1.3, Math.PI * 0.2)
  ctx.arc(cx + w * 0.24, cy, h * 0.15, Math.PI * 1.6, Math.PI * 0.6)
  ctx.closePath()
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
}

function drawGateway(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  const bodyH = h * 0.34
  const by = y + h * 0.3
  roundRect(ctx, x, by, w, bodyH, 4)
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + w * 0.12, by + bodyH / 2)
  ctx.lineTo(x + w * 0.3, by + bodyH / 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x + w * 0.16, by + bodyH / 2, 3, 0, Math.PI * 2)
  ctx.fillStyle = paint.accent
  ctx.fill()
  // Antenna
  ctx.beginPath()
  ctx.moveTo(x + w * 0.7, by)
  ctx.lineTo(x + w * 0.7, y + h * 0.08)
  ctx.stroke()
  // Signal arcs
  for (const [ax, radius] of [
    [x + w * 0.7, h * 0.14],
    [x + w * 0.7, h * 0.26],
  ] as const) {
    ctx.beginPath()
    ctx.arc(ax, y + h * 0.08, radius, -Math.PI / 2.4, Math.PI / 2.4)
    ctx.stroke()
  }
}

function drawClient(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  const screenW = w * 0.82
  const screenH = h * 0.66
  const sx = x + (w - screenW) / 2
  const sy = y + h * 0.08
  roundRect(ctx, sx, sy, screenW, screenH, 4)
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + w * 0.32, y + h * 0.78)
  ctx.lineTo(x + w * 0.68, y + h * 0.78)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + w / 2, y + h * 0.78)
  ctx.lineTo(x + w / 2, y + h * 0.9)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + w * 0.2, y + h * 0.9)
  ctx.lineTo(x + w * 0.8, y + h * 0.9)
  ctx.stroke()
}

function drawButton(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  roundRect(ctx, x, y, w, h, Math.min(10, h / 2))
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
  ctx.font = `600 ${Math.max(10, Math.round(h * 0.4))}px ui-sans-serif, system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = paint.stroke
  ctx.fillText('Button', x + w / 2, y + h / 2)
}

function drawInput(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  roundRect(ctx, x, y, w, h, 5)
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
  ctx.font = `${Math.max(9, Math.round(h * 0.34))}px ui-sans-serif, system-ui, sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = paint.stroke
  ctx.globalAlpha = 0.55
  ctx.fillText('Type…', x + 10, y + h / 2)
  ctx.globalAlpha = 1
}

function drawCard(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  roundRect(ctx, x, y, w, h, 5)
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
  roundRect(ctx, x + 8, y + 8, w - 16, h * 0.4, 3)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + 10, y + h * 0.6)
  ctx.lineTo(x + w - 10, y + h * 0.6)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + 10, y + h * 0.74)
  ctx.lineTo(x + w * 0.6, y + h * 0.74)
  ctx.stroke()
}

function drawModal(ctx: CanvasRenderingContext2D, shape: StampShape, paint: StampPaint) {
  const { x, y, w, h } = shape
  roundRect(ctx, x, y, w, h, 6)
  ctx.fillStyle = paint.fill
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x, y + h * 0.2)
  ctx.lineTo(x + w, y + h * 0.2)
  ctx.stroke()
  for (const i of [0, 1, 2] as const) {
    ctx.beginPath()
    ctx.arc(x + 12 + i * 8, y + h * 0.1, 2, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(x + 12, y + h * 0.38)
  ctx.lineTo(x + w - 12, y + h * 0.38)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + 12, y + h * 0.55)
  ctx.lineTo(x + w * 0.7, y + h * 0.55)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + 12, y + h * 0.72)
  ctx.lineTo(x + w * 0.5, y + h * 0.72)
  ctx.stroke()
}

/** Vector-draw a stamp into the current context (local coords assumed). */
export function drawStamp(ctx: CanvasRenderingContext2D, shape: StampShape, theme: Theme): void {
  const paint = paintOf(shape, theme)
  ctx.save()
  ctx.strokeStyle = paint.stroke
  ctx.lineWidth = Math.max(1, shape.style.strokeWidth)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([])
  switch (shape.kind) {
    case 'database':
      drawDatabase(ctx, shape, paint)
      break
    case 'server':
      drawServer(ctx, shape, paint)
      break
    case 'cloud':
      drawCloud(ctx, shape, paint)
      break
    case 'gateway':
      drawGateway(ctx, shape, paint)
      break
    case 'client':
      drawClient(ctx, shape, paint)
      break
    case 'button':
      drawButton(ctx, shape, paint)
      break
    case 'input':
      drawInput(ctx, shape, paint)
      break
    case 'card':
      drawCard(ctx, shape, paint)
      break
    case 'modal':
      drawModal(ctx, shape, paint)
      break
  }
  ctx.restore()
}