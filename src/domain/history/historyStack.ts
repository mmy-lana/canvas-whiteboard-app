import type { HistoryState } from '../../types/document'
import type { Shape } from '../../types/shapes'

export const HISTORY_LIMIT = 50

export function createHistory(): HistoryState {
  return { undo: [], redo: [] }
}

/** Push a snapshot of the pre-mutation shapes; drop oldest past the cap. */
export function pushHistory(history: HistoryState, snapshot: Shape[]): HistoryState {
  const undo = [...history.undo, structuredClone(snapshot)]
  if (undo.length > HISTORY_LIMIT) undo.shift()
  return { undo, redo: [] }
}

export function canUndo(history: HistoryState): boolean {
  return history.undo.length > 0
}

export function canRedo(history: HistoryState): boolean {
  return history.redo.length > 0
}

export function undo(history: HistoryState, current: Shape[]): { history: HistoryState; shapes: Shape[] | null } {
  if (history.undo.length === 0) return { history, shapes: null }
  const snapshot = history.undo[history.undo.length - 1]
  return {
    history: {
      undo: history.undo.slice(0, -1),
      redo: [...history.redo, structuredClone(current)],
    },
    shapes: structuredClone(snapshot),
  }
}

export function redo(history: HistoryState, current: Shape[]): { history: HistoryState; shapes: Shape[] | null } {
  if (history.redo.length === 0) return { history, shapes: null }
  const snapshot = history.redo[history.redo.length - 1]
  return {
    history: {
      undo: [...history.undo, structuredClone(current)],
      redo: history.redo.slice(0, -1),
    },
    shapes: structuredClone(snapshot),
  }
}

export function clearRedo(history: HistoryState): HistoryState {
  return { ...history, redo: [] }
}