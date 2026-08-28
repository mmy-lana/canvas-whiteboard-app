import type { DocumentState, SerializedDocument } from '../../types/document'
import { BLUEPRINT_VERSION, isBlueprintFile, normalizeBlueprintFile } from './storageSchema'

export const AUTOSAVE_KEY = 'blueprint:autosave'
export const AUTOSAVE_DEBOUNCE_MS = 500

/** Serialize the document subset worth recovering after a refresh. */
export function serializeDocument(state: DocumentState): SerializedDocument {
  return {
    app: 'blueprint',
    version: BLUEPRINT_VERSION,
    savedAt: new Date().toISOString(),
    theme: state.theme,
    grid: state.grid,
    camera: state.camera,
    frames: state.frames,
    shapes: state.shapes,
  }
}

export function saveAutosave(state: DocumentState): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(serializeDocument(state)))
  } catch {
    // Storage may be unavailable (private mode / quota); autosave is best-effort.
  }
}

export function loadAutosave(): SerializedDocument | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isBlueprintFile(parsed)) return null
    return normalizeBlueprintFile(parsed)
  } catch {
    return null
  }
}

export function clearAutosave(): void {
  try {
    localStorage.removeItem(AUTOSAVE_KEY)
  } catch {
    // no-op
  }
}