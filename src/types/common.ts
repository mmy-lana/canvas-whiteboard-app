/** Shared geometric primitives used across the domain layer. */

export interface Vec2 {
  x: number
  y: number
}

export interface Bounds {
  x: number
  y: number
  w: number
  h: number
}

export type Side = 'top' | 'right' | 'bottom' | 'left'

export type HandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate'

/** 2x2 rotation matrix (column-major convention matching ctx.transform). */
export interface Mat2 {
  a: number
  b: number
  c: number
  d: number
}