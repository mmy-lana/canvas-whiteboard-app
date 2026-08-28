import type { Vec2 } from './common'
import type {
  Camera,
  Frame,
  GridConfig,
  SerializedDocument,
  ThemeId,
  ToolId,
  UiState,
} from './document'
import type { Shape, ShapeStyle } from './shapes'

export type AlignMode =
  | 'left'
  | 'centerH'
  | 'right'
  | 'top'
  | 'centerV'
  | 'bottom'
  | 'distributeH'
  | 'distributeV'

export type Action =
  | { type: 'SET_TOOL'; tool: ToolId }
  | { type: 'SET_STYLE'; patch: Partial<ShapeStyle> }
  | { type: 'SET_GRID'; patch: Partial<GridConfig> }
  | { type: 'SET_THEME'; theme: ThemeId }
  | { type: 'SET_CAMERA'; camera: Camera }
  | { type: 'PAN_BY'; dx: number; dy: number }
  | { type: 'ZOOM_AT'; point: Vec2; zoom: number }
  | { type: 'RESET_VIEW' }
  | { type: 'FIT_CONTENT'; padding?: number; viewport?: { width: number; height: number; dpr: number } }
  | { type: 'UPDATE_SHAPES'; shapes: Shape[]; select?: string[]; history?: boolean }
  | { type: 'DELETE_SHAPES'; ids: string[] }
  | { type: 'DUPLICATE_SHAPES'; ids: string[] }
  | { type: 'SELECT'; ids: string[] }
  | { type: 'ALIGN'; mode: AlignMode }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'SET_SNAP'; enabled: boolean }
  | { type: 'SET_AUTOSNAP'; enabled: boolean }
  | { type: 'SET_PRESENTING'; presenting: boolean }
  | { type: 'SET_PRESENT_INDEX'; index: number }
  | { type: 'ADD_FRAME'; frame: Frame }
  | { type: 'UPDATE_FRAME'; frame: Frame }
  | { type: 'DELETE_FRAME'; id: string }
  | { type: 'CLEAR_FRAMES' }
  | { type: 'SET_UI'; patch: Partial<UiState> }
  | { type: 'SHOW_TOAST'; message: string }
  | { type: 'DISMISS_TOAST' }
  | { type: 'MARK_SAVED' }
  | { type: 'LOAD_DOCUMENT'; payload: SerializedDocument }
  | { type: 'NEW_DOCUMENT' }

export type ActionType = Action['type']

/** Reducer actions that mutate document content and therefore push history. */
export const CONTENT_ACTIONS: ReadonlySet<ActionType> = new Set<ActionType>([
  'UPDATE_SHAPES',
  'DELETE_SHAPES',
  'DUPLICATE_SHAPES',
  'ALIGN',
  'ADD_FRAME',
  'UPDATE_FRAME',
  'DELETE_FRAME',
  'CLEAR_FRAMES',
])