import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Action } from '../types/actions'
import type { DocumentState } from '../types/document'
import { whiteboardReducer, INITIAL_STATE } from './whiteboardReducer'
import { useCanvasEngine, type CanvasEngine } from '../hooks/useCanvasEngine'
import { useAutosave } from '../hooks/useAutosave'
import { useHotkeys } from '../hooks/useHotkeys'
import { useTheme } from '../hooks/useTheme'

export interface WhiteboardContextValue {
  state: DocumentState
  dispatch(action: Action): void
  engine: CanvasEngine
}

const WhiteboardContext = createContext<WhiteboardContextValue | null>(null)

export function WhiteboardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(whiteboardReducer, INITIAL_STATE)
  const stateRef = useRef(state)

  // Keep the ref in sync after commit so engine callbacks read the latest state.
  useEffect(() => {
    stateRef.current = state
  })

  const getState = useCallback(() => stateRef.current, [])
  const engine = useCanvasEngine({ getState, dispatch })

  useTheme(state.theme)
  useAutosave(state, dispatch)
  useHotkeys({ getState, dispatch, engine })

  // Redraw whenever committed state changes (camera, shapes, selection, …).
  useEffect(() => {
    engine.requestRender()
  }, [engine, state.camera, state.shapes, state.frames, state.selectedIds, state.tool, state.theme, state.grid])

  const value = useMemo(() => ({ state, dispatch, engine }), [state, dispatch, engine])
  return <WhiteboardContext.Provider value={value}>{children}</WhiteboardContext.Provider>
}

export function useWhiteboard(): WhiteboardContextValue {
  const ctx = useContext(WhiteboardContext)
  if (!ctx) throw new Error('useWhiteboard must be used inside <WhiteboardProvider>.')
  return ctx
}