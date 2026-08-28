import { useEffect, useRef } from 'react'
import type { Action } from '../types/actions'
import type { DocumentState } from '../types/document'
import { AUTOSAVE_DEBOUNCE_MS, loadAutosave, saveAutosave } from '../domain/storage/autosave'

/** Debounced autosave + refresh recovery (non-blocking toast on recovery). */
export function useAutosave(state: DocumentState, dispatch: (action: Action) => void): void {
  const recovered = useRef(false)

  useEffect(() => {
    if (recovered.current) return
    recovered.current = true
    const doc = loadAutosave()
    if (doc && doc.shapes.length > 0) {
      dispatch({ type: 'LOAD_DOCUMENT', payload: doc })
      dispatch({ type: 'SHOW_TOAST', message: 'Recovered unsaved work' })
    }
  }, [dispatch])

  useEffect(() => {
    const timer = window.setTimeout(() => saveAutosave(state), AUTOSAVE_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [state])
}