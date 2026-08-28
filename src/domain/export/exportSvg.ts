import type { Bounds } from '../../types/common'
import type { GridConfig, ThemeId } from '../../types/document'
import type { Shape } from '../../types/shapes'
import { arrowHeadPolygons } from '../shapes/shapeGeometry'
import { wrapLines } from '../shapes/textLayout'
import { stampToSvg } from '../stamps/stampSvg'
import { exportViewBox } from './exportBounds'
import { dimensionGeometry } from '../algorithms/dimension'
import { formatDistance } from '../../lib/format'
import { rad2deg } from '../../lib/math'
import { getTheme } from '../themes/themes'
import type { Theme } from '../themes/themeTypes'

export interface SvgExportOptions {
  themeId?: ThemeId
  grid?: GridConfig
  title?: string
}

function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function num(v: number): string {
  return `${Math.round(v * 100) / 100}`
}

function dashAttr(dash: 'solid' | 'dashed'): string {
  return dash === 'dashed' ? ' stroke-dasharray="10 8"' : ''
}

function opacityAttr(opacity: number): string {
  return opacity < 1 ? ` opacity="${num(opacity)}"` : ''
}

function rotationGroup(shape: { x: number; y: number; w: number; h: number }, rotation: number): string {
  if (rotation === 0) return ''
  const cx = shape.x + shape.w / 2
  const cy = shape.y + shape.h / 2
  return `<g transform="rotate(${num(rad2deg(rotation))} ${num(cx)} ${num(cy)})">`
}

function strokeAttrs(shape: Shape): string {
  return (
    `stroke="${esc(shape.style.stroke)}" stroke-width="${num(shape.style.strokeWidth)}"` +
    ` fill="${shape.style.fill === 'none' || shape.style.fill === '' ? 'none' : esc(shape.style.fill)}"` +
    ` stroke-linecap="round" stroke-linejoin="round"${dashAttr(shape.style.dash)}${opacityAttr(shape.style.opacity)}`
  )
}

function strokeOnlyAttrs(shape: Shape): string {
  return (
    `stroke="${esc(shape.style.stroke)}" stroke-width="${num(shape.style.strokeWidth)}"` +
    ` fill="none" stroke-linecap="round" stroke-linejoin="round"${dashAttr(shape.style.dash)}${opacityAttr(shape.style.opacity)}`
  )
}

function shapeToSvg(shape: Shape, theme: Theme): string {
  const attrs = strokeAttrs(shape)
  const lineAttrs = strokeOnlyAttrs(shape)
  switch (shape.type) {
    case 'freehand': {
      const pts = shape.points
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`).join(' ')
      return `<path d="${d}"${attrs}/>`
    }
    case 'line':
      return `<line x1="${num(shape.points[0].x)}" y1="${num(shape.points[0].y)}" x2="${num(shape.points[1].x)}" y2="${num(shape.points[1].y)}"${attrs}/>`
    case 'arrow': {
      const [a, b] = shape.points
      const body = `<line x1="${num(a.x)}" y1="${num(a.y)}" x2="${num(b.x)}" y2="${num(b.y)}"${lineAttrs}/>`
      const heads = arrowHeadPolygons(shape)
        .map(
          (poly) =>
            `<polygon points="${poly.map((p) => `${num(p.x)},${num(p.y)}`).join(' ')}" fill="${esc(shape.style.stroke)}" stroke="none"${opacityAttr(shape.style.opacity)}/>`,
        )
        .join('')
      return body + heads
    }
    case 'rect': {
      const g = rotationGroup(shape, shape.rotation)
      const inner = `<rect x="${num(shape.x)}" y="${num(shape.y)}" width="${num(shape.w)}" height="${num(shape.h)}"${attrs}/>`
      return g ? g + inner + '</g>' : inner
    }
    case 'ellipse': {
      const g = rotationGroup(shape, shape.rotation)
      const inner = `<ellipse cx="${num(shape.x + shape.w / 2)}" cy="${num(shape.y + shape.h / 2)}" rx="${num(shape.w / 2)}" ry="${num(shape.h / 2)}"${attrs}/>`
      return g ? g + inner + '</g>' : inner
    }
    case 'diamond': {
      const cx = shape.x + shape.w / 2
      const cy = shape.y + shape.h / 2
      const pts = [
        { x: cx, y: shape.y },
        { x: shape.x + shape.w, y: cy },
        { x: cx, y: shape.y + shape.h },
        { x: shape.x, y: cy },
      ]
      const g = rotationGroup(shape, shape.rotation)
      const inner = `<polygon points="${pts.map((p) => `${num(p.x)},${num(p.y)}`).join(' ')}"${attrs}/>`
      return g ? g + inner + '</g>' : inner
    }
    case 'text': {
      const g = rotationGroup(shape, shape.rotation)
      const lines = wrapLines(null, shape.text, shape.w, shape.fontSize)
      const tspans = lines
        .map(
          (line, i) =>
            `<tspan x="${num(shape.x)}" dy="${i === 0 ? 0 : shape.fontSize * 1.25}">${esc(line)}</tspan>`,
        )
        .join('')
      const text = `<text x="${num(shape.x)}" y="${num(shape.y)}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${num(shape.fontSize)}" font-weight="600" fill="${esc(shape.style.stroke)}"${opacityAttr(shape.style.opacity)}>${tspans}</text>`
      return g ? g + text + '</g>' : text
    }
    case 'dimension': {
      const geo = dimensionGeometry(shape)
      const line = `<line x1="${num(geo.aOff.x)}" y1="${num(geo.aOff.y)}" x2="${num(geo.bOff.x)}" y2="${num(geo.bOff.y)}"${lineAttrs}/>`
      const tickA = `<line x1="${num(geo.a.x - geo.n.x * 10)}" y1="${num(geo.a.y - geo.n.y * 10)}" x2="${num(geo.a.x + geo.n.x * 10)}" y2="${num(geo.a.y + geo.n.y * 10)}"${lineAttrs}/>`
      const tickB = `<line x1="${num(geo.b.x - geo.n.x * 10)}" y1="${num(geo.b.y - geo.n.y * 10)}" x2="${num(geo.b.x + geo.n.x * 10)}" y2="${num(geo.b.y + geo.n.y * 10)}"${lineAttrs}/>`
      const label = `<text x="${num(geo.labelPos.x)}" y="${num(geo.labelPos.y)}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" font-weight="600" fill="${esc(shape.style.stroke)}" text-anchor="middle">${esc(formatDistance(geo.length))}</text>`
      return line + tickA + tickB + label
    }
    case 'stamp': {
      const g = rotationGroup(shape, shape.rotation)
      const inner = stampToSvg(shape, theme)
      return g ? g + inner + '</g>' : inner
    }
  }
}

/** Serialize the scene model to an editable SVG string. */
export function exportToSvg(shapes: Shape[], options: SvgExportOptions = {}): string {
  const theme = getTheme(options.themeId ?? 'navy')
  const viewBox = exportViewBox(shapes)
  const body = shapes.map((s) => shapeToSvg(s, theme)).join('\n  ')
  const grid = options.grid?.visible ? gridToSvg(viewBox, options.grid) : ''
  const title = options.title ? `<title>${esc(options.title)}</title>\n  ` : ''
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(viewBox.w)}" height="${num(viewBox.h)}" viewBox="${num(viewBox.x)} ${num(viewBox.y)} ${num(viewBox.w)} ${num(viewBox.h)}" role="img">\n  ${title}<rect x="${num(viewBox.x)}" y="${num(viewBox.y)}" width="${num(viewBox.w)}" height="${num(viewBox.h)}" fill="${esc(theme.canvasBg)}"/>\n  ${grid}${body}\n</svg>`
  )
}

function gridToSvg(bounds: Bounds, grid: GridConfig): string {
  const size = grid.size
  const startX = Math.floor(bounds.x / size) * size
  const startY = Math.floor(bounds.y / size) * size
  const lines: string[] = []
  for (let x = startX; x <= bounds.x + bounds.w; x += size) {
    lines.push(
      `<line x1="${num(x)}" y1="${num(bounds.y)}" x2="${num(x)}" y2="${num(bounds.y + bounds.h)}" stroke="#94A3B8" stroke-opacity="0.35" stroke-width="0.5"/>`,
    )
  }
  for (let y = startY; y <= bounds.y + bounds.h; y += size) {
    lines.push(
      `<line x1="${num(bounds.x)}" y1="${num(y)}" x2="${num(bounds.x + bounds.w)}" y2="${num(y)}" stroke="#94A3B8" stroke-opacity="0.35" stroke-width="0.5"/>`,
    )
  }
  return lines.join('\n  ')
}