import type { BboxShape, Shape, StampShape } from '../types/shapes'

const BBOX_TYPES: ReadonlySet<Shape['type']> = new Set(['rect', 'ellipse', 'diamond', 'text', 'stamp'])
const POINT_TYPES: ReadonlySet<Shape['type']> = new Set(['freehand', 'line', 'arrow', 'dimension'])

export function isBboxShape(shape: Shape): shape is BboxShape {
  return BBOX_TYPES.has(shape.type)
}

export function isPointShape(shape: Shape): shape is Extract<Shape, { points: unknown[] }> {
  return POINT_TYPES.has(shape.type)
}

export function isFreehand(shape: Shape): shape is Extract<Shape, { type: 'freehand' }> {
  return shape.type === 'freehand'
}

export function isLine(shape: Shape): shape is Extract<Shape, { type: 'line' }> {
  return shape.type === 'line'
}

export function isRect(shape: Shape): shape is Extract<Shape, { type: 'rect' }> {
  return shape.type === 'rect'
}

export function isEllipse(shape: Shape): shape is Extract<Shape, { type: 'ellipse' }> {
  return shape.type === 'ellipse'
}

export function isDiamond(shape: Shape): shape is Extract<Shape, { type: 'diamond' }> {
  return shape.type === 'diamond'
}

export function isArrow(shape: Shape): shape is Extract<Shape, { type: 'arrow' }> {
  return shape.type === 'arrow'
}

export function isText(shape: Shape): shape is Extract<Shape, { type: 'text' }> {
  return shape.type === 'text'
}

export function isDimension(shape: Shape): shape is Extract<Shape, { type: 'dimension' }> {
  return shape.type === 'dimension'
}

export function isStamp(shape: Shape): shape is StampShape {
  return shape.type === 'stamp'
}

export function isConnector(shape: Shape): boolean {
  return shape.type === 'arrow' || shape.type === 'dimension'
}

export function isResizable(shape: Shape): boolean {
  return BBOX_TYPES.has(shape.type) || shape.type === 'freehand'
}