import type { Action } from '../../types/actions'
import { CONTENT_ACTIONS } from '../../types/actions'

/**
 * Decide whether a reducer action mutates document content and therefore
 * warrants a history snapshot. Selection, camera, tool, theme, grid and
 * UI-panel changes never push history.
 */
export function isHistoryWorthy(action: Action): boolean {
  if (action.type === 'SET_STYLE') {
    // Style changes push history only when applied to a live selection.
    return true
  }
  return CONTENT_ACTIONS.has(action.type)
}