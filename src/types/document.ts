import type { Shape, ShapeStyle, StampKind } from './shapes'

export type ThemeId = 'navy' | 'chalk' | 'grid'

export type GridType = 'square' | 'dot' | 'isometric'

export type UiScale = 'compact' | 'default' | 'large'

export interface GridConfig {
  type: GridType
  size: number
  visible: boolean
}

export interface Camera {
  x: number
  y: number
  zoom: number
}

export interface Viewport {
  width: number
  height: number
  dpr: number
}

export type ToolId =
  | 'select'
  | 'brush'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'text'
  | 'lasso'
  | 'dimension'
  | 'pan'
  | 'stamp'

export interface Frame {
  id: string
  title: string
  x: number
  y: number
  w: number
  h: number
}

/** Undo/redo snapshot stacks over the ordered shape list. */
export interface HistoryState {
  undo: Shape[][]
  redo: Shape[][]
}

export interface ToastState {
  id: number
  message: string
}

export interface UiState {
  helpOpen: boolean
  exportOpen: boolean
  saveLoadOpen: boolean
  propertiesOpen: boolean
  stampsOpen: boolean
  moreOpen: boolean
  toast: ToastState | null
  /** Id of the text shape currently open in the in-canvas editor (null = none). */
  editingTextId: string | null
  /** UI scale for the floating toolbars (compact/default/large). */
  uiScale: UiScale
  /** Desktop tool dock collapsed to a tiny floating icon. */
  toolDockCollapsed: boolean
  /** Desktop property bar minimized to a thin bar. */
  propertiesCollapsed: boolean
}

export interface DocumentState {
  shapes: Shape[]
  camera: Camera
  theme: ThemeId
  grid: GridConfig
  tool: ToolId
  currentStyle: ShapeStyle
  selectedIds: string[]
  frames: Frame[]
  presentIndex: number
  presenting: boolean
  snapEnabled: boolean
  autoSnap: boolean
  history: HistoryState
  ui: UiState
  /** JSON snapshot of the last saved/loaded document content for dirty tracking. */
  lastSaved: string | null
}

/** The on-disk `.blueprint` JSON schema (see domain/storage/storageSchema). */
export interface SerializedDocument {
  app: 'blueprint'
  version: number
  savedAt: string
  theme: ThemeId
  grid: GridConfig
  camera: Camera
  frames: Frame[]
  shapes: Shape[]
}

/** Minimal payload describing a stamp placement. */
export interface StampPlacement {
  kind: StampKind
  x: number
  y: number
  w: number
  h: number
}