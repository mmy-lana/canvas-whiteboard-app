import type { Side, Vec2 } from './common'

export type ShapeType =
  | 'freehand'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'text'
  | 'dimension'
  | 'stamp'

export type DashStyle = 'solid' | 'dashed'

export interface ShapeStyle {
  stroke: string
  fill: string
  strokeWidth: number
  dash: DashStyle
  opacity: number
  /** Default font size (px) applied to newly created text shapes. */
  fontSize?: number
}

/** A connector endpoint bound to a shape's connection point (magnetic snap). */
export interface Binding {
  shapeId: string
  side: Side
}

interface BaseShape {
  id: string
  type: ShapeType
  /** Rotation in radians about the shape's own center. */
  rotation: number
  style: ShapeStyle
}

export interface FreehandShape extends BaseShape {
  type: 'freehand'
  points: Vec2[]
}

export interface LineShape extends BaseShape {
  type: 'line'
  points: [Vec2, Vec2]
}

export interface RectShape extends BaseShape {
  type: 'rect'
  x: number
  y: number
  w: number
  h: number
}

export interface EllipseShape extends BaseShape {
  type: 'ellipse'
  x: number
  y: number
  w: number
  h: number
}

export interface DiamondShape extends BaseShape {
  type: 'diamond'
  x: number
  y: number
  w: number
  h: number
}

export interface ArrowShape extends BaseShape {
  type: 'arrow'
  points: [Vec2, Vec2]
  bindings?: { start?: Binding; end?: Binding }
}

export interface TextShape extends BaseShape {
  type: 'text'
  x: number
  y: number
  w: number
  h: number
  text: string
  fontSize: number
}

export interface DimensionShape extends BaseShape {
  type: 'dimension'
  points: [Vec2, Vec2]
  bindings?: { start?: Binding; end?: Binding }
}

export type StampKind = 'database' | 'server' | 'cloud' | 'gateway' | 'client' | 'button' | 'input' | 'card' | 'modal'

export interface StampShape extends BaseShape {
  type: 'stamp'
  x: number
  y: number
  w: number
  h: number
  kind: StampKind
}

export type Shape =
  | FreehandShape
  | LineShape
  | RectShape
  | EllipseShape
  | DiamondShape
  | ArrowShape
  | TextShape
  | DimensionShape
  | StampShape

/** Helper describing every shape that stores an axis-aligned box (x/y/w/h). */
export type BboxShape = RectShape | EllipseShape | DiamondShape | TextShape | StampShape