import type { Shape } from '../../types/shapes'
import type { Action } from '../../types/actions'

export type {
  PointerEvt,
  MutableTransient,
  RectScreen,
  ToolContext,
  ToolController,
} from '../../types/tools'

export interface ToolContextish {
  dispatch(action: Action): void
}

/** Replace shapes by id in a list (upsert: new ids append at the end). */
export function replaceByIds(shapes: Shape[], updated: Shape[]): Shape[] {
  const map = new Map(updated.map((s) => [s.id, s]))
  const existing = shapes.map((s) => map.get(s.id) ?? s)
  const added = updated.filter((s) => !shapes.some((existingShape) => existingShape.id === s.id))
  return [...existing, ...added]
}