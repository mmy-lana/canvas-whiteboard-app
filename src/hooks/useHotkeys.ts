import { useCallback, useEffect, useRef } from 'react'
import type { Action } from '../types/actions'
import type { DocumentState, ToolId } from '../types/document'
import type { Shape } from '../types/shapes'
import type { CanvasEngine } from './useCanvasEngine'
import { translateShape } from '../domain/shapes/shapeGeometry'
import { isTypingTarget } from './usePointerEvents'
import { id } from '../lib/id'

const TOOL_KEYS: Record<string, ToolId> = {
  v: 'select',
  b: 'brush',
  l: 'line',
  r: 'rect',
  o: 'ellipse',
  d: 'diamond',
  a: 'arrow',
  t: 'text',
  m: 'lasso',
  n: 'dimension',
  h: 'pan',
}

export interface HotkeyDeps {
  getState(): DocumentState
  dispatch(action: Action): void
  engine: CanvasEngine
}

/** Global keyboard shortcuts: tools, undo/redo, delete, duplicate, present, help. */
export function useHotkeys({ getState, dispatch, engine }: HotkeyDeps): void {
  const clipboardRef = useRef<Shape[]>([])

  const copySelection = useCallback(() => {
    const state = getState()
    const selected = new Set(state.selectedIds)
    clipboardRef.current = state.shapes
      .filter((s) => selected.has(s.id))
      .map((s) => structuredClone(s))
  }, [getState])

  const pasteClipboard = useCallback(() => {
    if (clipboardRef.current.length === 0) return
    const copies = clipboardRef.current.map((s) => translateShape({ ...structuredClone(s), id: id() }, 24, 24))
    dispatch({ type: 'UPDATE_SHAPES', shapes: copies, select: copies.map((s) => s.id), history: true })
  }, [dispatch])

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const state = getState()
      const mod = e.metaKey || e.ctrlKey

      if (mod) {
        switch (e.key.toLowerCase()) {
          case 'z':
            e.preventDefault()
            if (e.shiftKey) dispatch({ type: 'REDO' })
            else dispatch({ type: 'UNDO' })
            return
          case 'y':
            e.preventDefault()
            dispatch({ type: 'REDO' })
            return
          case 'd':
            e.preventDefault()
            if (state.selectedIds.length > 0) dispatch({ type: 'DUPLICATE_SHAPES', ids: state.selectedIds })
            return
          case 'a':
            e.preventDefault()
            dispatch({ type: 'SELECT', ids: state.shapes.map((s) => s.id) })
            return
          case 'c':
            e.preventDefault()
            copySelection()
            return
          case 'v':
            e.preventDefault()
            pasteClipboard()
            return
          case 's':
            e.preventDefault()
            dispatch({ type: 'SET_UI', patch: { saveLoadOpen: true } })
            return
        }
        return
      }

      // While typing in an input/textarea, leave the keys to the control.
      if (isTypingTarget(e.target)) return

      if (e.key === 'Escape') {
        if (engine.transient.editingText) {
          engine.closeTextEditor()
          return
        }
        if (state.presenting) {
          dispatch({ type: 'SET_PRESENTING', presenting: false })
          return
        }
        if (state.ui.helpOpen || state.ui.exportOpen || state.ui.saveLoadOpen || state.ui.stampsOpen || state.ui.moreOpen) {
          dispatch({ type: 'SET_UI', patch: { helpOpen: false, exportOpen: false, saveLoadOpen: false, stampsOpen: false, moreOpen: false } })
          return
        }
        dispatch({ type: 'SELECT', ids: [] })
        return
      }

      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) engine.setSpaceHeld(true)
        return
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedIds.length > 0) {
          e.preventDefault()
          dispatch({ type: 'DELETE_SHAPES', ids: state.selectedIds })
        }
        return
      }

      switch (e.key.toLowerCase()) {
        case '?':
          dispatch({ type: 'SET_UI', patch: { helpOpen: !state.ui.helpOpen } })
          break
        case '+':
        case '=':
          engine.zoomBy(1.2)
          break
        case '-':
          engine.zoomBy(1 / 1.2)
          break
        case '0':
          engine.resetView()
          break
        case 'f':
          engine.fitContent()
          break
        case 'g':
          dispatch({ type: 'SET_GRID', patch: { visible: !state.grid.visible } })
          break
        default: {
          const tool = TOOL_KEYS[e.key.toLowerCase()]
          if (tool) dispatch({ type: 'SET_TOOL', tool })
        }
      }
    },
    [copySelection, dispatch, engine, getState, pasteClipboard],
  )

  const onKeyUp = useCallback(
    (e: KeyboardEvent) => {
      if (e.code === 'Space') engine.setSpaceHeld(false)
    },
    [engine],
  )

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [onKeyDown, onKeyUp])
}