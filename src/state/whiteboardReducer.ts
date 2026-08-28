import type { Action } from '../types/actions'
import type { DocumentState } from '../types/document'
import type { Shape } from '../types/shapes'
import {
  pushHistory,
  undo as undoHistory,
  redo as redoHistory,
  createHistory,
} from '../domain/history/historyStack'
import { rebindConnectors } from '../domain/algorithms/magneticSnap'
import { alignShapes } from '../domain/algorithms/alignment'
import { panBy, resetCamera, zoomAtPoint } from '../domain/canvas/camera'
import { cameraForBounds } from '../lib/transform'
import { bboxOf, translateShape } from '../domain/shapes/shapeGeometry'
import { unionBoundsMany } from '../lib/geometry'
import { getTheme } from '../domain/themes/themes'
import { id } from '../lib/id'
import { replaceByIds } from '../domain/tools/toolTypes'

export const DEFAULT_STYLE = {
  stroke: '#22D3EE',
  fill: 'none',
  strokeWidth: 2,
  dash: 'solid',
  opacity: 1,
  fontSize: 18,
} as const

export const INITIAL_STATE: DocumentState = {
  shapes: [],
  camera: { x: 0, y: 0, zoom: 1 },
  theme: 'navy',
  grid: { type: 'square', size: 24, visible: true },
  tool: 'select',
  currentStyle: { ...DEFAULT_STYLE, stroke: getTheme('navy').defaultStroke },
  selectedIds: [],
  frames: [],
  presentIndex: 0,
  presenting: false,
  snapEnabled: true,
  autoSnap: true,
  history: createHistory(),
  ui: {
    helpOpen: false,
    exportOpen: false,
    saveLoadOpen: false,
    propertiesOpen: false,
    stampsOpen: false,
    moreOpen: false,
    toast: null,
    editingTextId: null,
    uiScale: 'default',
    toolDockCollapsed: false,
    propertiesCollapsed: false,
  },
  lastSaved: null,
}

function contentBoundsOf(shapes: Shape[]): { x: number; y: number; w: number; h: number } | null {
  const bounds = shapes.map((s) => bboxOf(s))
  return unionBoundsMany(bounds)
}

function serializeForDirty(state: DocumentState): string {
  return JSON.stringify({
    shapes: state.shapes,
    frames: state.frames,
    theme: state.theme,
    grid: state.grid,
    camera: state.camera,
  })
}

/** Commit new shapes with a history snapshot of the previous list. */
function commit(state: DocumentState, nextShapes: Shape[]): DocumentState {
  const rebound = rebindConnectors(nextShapes)
  return { ...state, shapes: rebound, history: pushHistory(state.history, state.shapes) }
}

function syncSelection(state: DocumentState): DocumentState {
  const existing = new Set(state.shapes.map((s) => s.id))
  const selectedIds = state.selectedIds.filter((id) => existing.has(id))
  return selectedIds.length === state.selectedIds.length ? state : { ...state, selectedIds }
}

export function whiteboardReducer(state: DocumentState, action: Action): DocumentState {
  switch (action.type) {
    case 'SET_TOOL':
      return { ...state, tool: action.tool }

    case 'SET_STYLE': {
      const patch = action.patch
      const currentStyle = { ...state.currentStyle, ...patch }
      if (state.selectedIds.length === 0) return { ...state, currentStyle }
      const selected = new Set(state.selectedIds)
      const updated = state.shapes.map((s) =>
        selected.has(s.id) ? { ...s, style: { ...s.style, ...patch } } : s,
      )
      return commit({ ...state, currentStyle }, updated)
    }

    case 'SET_GRID':
      return { ...state, grid: { ...state.grid, ...action.patch } }

    case 'SET_THEME': {
      const theme = getTheme(action.theme)
      const previous = getTheme(state.theme)
      const currentStyle =
        state.currentStyle.stroke === previous.defaultStroke
          ? { ...state.currentStyle, stroke: theme.defaultStroke }
          : state.currentStyle
      return { ...state, theme: action.theme, currentStyle }
    }

    case 'SET_CAMERA':
      return { ...state, camera: action.camera }

    case 'PAN_BY':
      return { ...state, camera: panBy(state.camera, action.dx, action.dy) }

    case 'ZOOM_AT':
      return { ...state, camera: zoomAtPoint(state.camera, action.point, action.zoom) }

    case 'RESET_VIEW':
      return { ...state, camera: resetCamera(1) }

    case 'FIT_CONTENT': {
      const bounds = contentBoundsOf(state.shapes)
      if (!bounds) return { ...state, camera: resetCamera(1) }
      const viewport = action.viewport ?? { width: 1200, height: 800, dpr: 1 }
      return { ...state, camera: cameraForBounds(bounds, viewport, action.padding ?? 80) }
    }

    case 'UPDATE_SHAPES': {
      const next = replaceByIds(state.shapes, action.shapes)
      const nextState = action.history === false ? { ...state, shapes: rebindConnectors(next) } : commit(state, next)
      if (action.select) {
        const valid = action.select.filter((id) => nextState.shapes.some((s) => s.id === id))
        return { ...nextState, selectedIds: valid }
      }
      return nextState
    }

    case 'DELETE_SHAPES': {
      const ids = new Set(action.ids)
      const next = state.shapes.filter((s) => !ids.has(s.id))
      return { ...commit(state, next), selectedIds: [] }
    }

    case 'DUPLICATE_SHAPES': {
      const ids = new Set(action.ids)
      const selected = state.shapes.filter((s) => ids.has(s.id))
      if (selected.length === 0) return state
      const copies = selected.map((s) => translateShape({ ...structuredClone(s), id: id() }, 24, 24))
      const next = [...state.shapes, ...copies]
      return { ...commit(state, next), selectedIds: copies.map((s) => s.id) }
    }

    case 'SELECT': {
      const valid = action.ids.filter((id) => state.shapes.some((s) => s.id === id))
      return { ...state, selectedIds: valid }
    }

    case 'ALIGN':
      return commit(state, alignShapes(state.shapes, new Set(state.selectedIds), action.mode))

    case 'UNDO': {
      const result = undoHistory(state.history, state.shapes)
      if (!result.shapes) return state
      const next = { ...state, shapes: result.shapes, history: result.history }
      return syncSelection(next)
    }

    case 'REDO': {
      const result = redoHistory(state.history, state.shapes)
      if (!result.shapes) return state
      const next = { ...state, shapes: result.shapes, history: result.history }
      return syncSelection(next)
    }

    case 'SET_SNAP':
      return { ...state, snapEnabled: action.enabled }

    case 'SET_AUTOSNAP':
      return { ...state, autoSnap: action.enabled }

    case 'SET_PRESENTING':
      return { ...state, presenting: action.presenting, selectedIds: [] }

    case 'SET_PRESENT_INDEX':
      return { ...state, presentIndex: Math.max(0, action.index) }

    case 'ADD_FRAME':
      return { ...state, frames: [...state.frames, action.frame] }

    case 'UPDATE_FRAME':
      return {
        ...state,
        frames: state.frames.map((f) => (f.id === action.frame.id ? action.frame : f)),
      }

    case 'DELETE_FRAME':
      return { ...state, frames: state.frames.filter((f) => f.id !== action.id) }

    case 'CLEAR_FRAMES':
      return { ...state, frames: [], presentIndex: 0 }

    case 'SET_UI':
      return { ...state, ui: { ...state.ui, ...action.patch } }

    case 'SHOW_TOAST':
      return {
        ...state,
        ui: { ...state.ui, toast: { id: Date.now(), message: action.message } },
      }

    case 'DISMISS_TOAST':
      return { ...state, ui: { ...state.ui, toast: null } }

    case 'MARK_SAVED':
      return { ...state, lastSaved: serializeForDirty(state) }

    case 'LOAD_DOCUMENT': {
      const payload = action.payload
      const theme = getTheme(payload.theme)
      const nextState: DocumentState = {
        ...INITIAL_STATE,
        shapes: payload.shapes,
        camera: payload.camera,
        theme: payload.theme,
        grid: payload.grid,
        frames: payload.frames,
        currentStyle: { ...state.currentStyle, stroke: theme.defaultStroke },
        lastSaved: null,
      }
      return {
        ...nextState,
        lastSaved: serializeForDirty(nextState),
      }
    }

    case 'NEW_DOCUMENT':
      return {
        ...INITIAL_STATE,
        theme: state.theme,
        currentStyle: { ...INITIAL_STATE.currentStyle, stroke: getTheme(state.theme).defaultStroke },
      }
  }
}