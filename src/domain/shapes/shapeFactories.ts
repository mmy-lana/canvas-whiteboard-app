import type { Vec2 } from '../../types/common'
import type {
  ArrowShape,
  BboxShape,
  Binding,
  DimensionShape,
  EllipseShape,
  DiamondShape,
  FreehandShape,
  LineShape,
  RectShape,
  ShapeStyle,
  StampKind,
  StampShape,
  TextShape,
} from '../../types/shapes'
import { id } from '../../lib/id'
import { boundsFromPoints } from '../../lib/geometry'
import { stampDefaultSize } from '../stamps/stampCatalog'
import { measureText, wrapLines, textFont } from './textLayout'

let scratch: CanvasRenderingContext2D | null = null
function getScratch(): CanvasRenderingContext2D | null {
  if (scratch) return scratch
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    scratch = canvas.getContext('2d')
  }
  return scratch
}

export function createFreehand(points: Vec2[], style: ShapeStyle): FreehandShape {
  return { id: id('freehand'), type: 'freehand', rotation: 0, style, points: [...points] }
}

export function createLine(start: Vec2, end: Vec2, style: ShapeStyle): LineShape {
  return { id: id('line'), type: 'line', rotation: 0, style, points: [start, end] }
}

export function createRect(a: Vec2, b: Vec2, style: ShapeStyle): RectShape {
  const { x, y, w, h } = boundsFromPoints(a, b)
  return { id: id('rect'), type: 'rect', rotation: 0, style, x, y, w, h }
}

export function createRectFrom(x: number, y: number, w: number, h: number, style: ShapeStyle): RectShape {
  return { id: id('rect'), type: 'rect', rotation: 0, style, x, y, w, h }
}

export function createEllipse(a: Vec2, b: Vec2, style: ShapeStyle): EllipseShape {
  const { x, y, w, h } = boundsFromPoints(a, b)
  return { id: id('ellipse'), type: 'ellipse', rotation: 0, style, x, y, w, h }
}

export function createDiamond(a: Vec2, b: Vec2, style: ShapeStyle): DiamondShape {
  const { x, y, w, h } = boundsFromPoints(a, b)
  return { id: id('diamond'), type: 'diamond', rotation: 0, style, x, y, w, h }
}

export function createArrow(
  start: Vec2,
  end: Vec2,
  style: ShapeStyle,
  bindings?: { start?: Binding; end?: Binding },
): ArrowShape {
  return { id: id('arrow'), type: 'arrow', rotation: 0, style, points: [start, end], bindings }
}

export function createText(x: number, y: number, text: string, style: ShapeStyle, fontSize = 18): TextShape {
  const ctx = getScratch()
  const measured = measureText(ctx, text, fontSize)
  const lines = wrapLines(ctx, text, Math.max(40, measured.width), fontSize)
  const lineHeight = fontSize * 1.25
  return {
    id: id('text'),
    type: 'text',
    rotation: 0,
    style,
    x,
    y,
    w: Math.max(measured.width, 40),
    h: Math.max(measured.height, lines.length * lineHeight),
    text,
    fontSize,
  }
}

export function createDimension(
  a: Vec2,
  b: Vec2,
  style: ShapeStyle,
  bindings?: { start?: Binding; end?: Binding },
): DimensionShape {
  return { id: id('dimension'), type: 'dimension', rotation: 0, style, points: [a, b], bindings }
}

export function createStamp(kind: StampKind, x: number, y: number, style: ShapeStyle, w?: number, h?: number): StampShape {
  const size = stampDefaultSize(kind)
  return {
    id: id('stamp'),
    type: 'stamp',
    rotation: 0,
    style,
    kind,
    x,
    y,
    w: w ?? size.w,
    h: h ?? size.h,
  }
}

/** Normalize a bbox shape so w/h are positive (flip negative dimensions). */
export function normalizeBbox(shape: BboxShape): BboxShape {
  if (shape.w >= 0 && shape.h >= 0) return shape
  const x = shape.w < 0 ? shape.x + shape.w : shape.x
  const y = shape.h < 0 ? shape.y + shape.h : shape.y
  return { ...shape, x, y, w: Math.abs(shape.w), h: Math.abs(shape.h) }
}

export { textFont }