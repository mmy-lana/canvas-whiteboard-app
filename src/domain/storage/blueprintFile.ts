import type { DocumentState, SerializedDocument } from '../../types/document'
import { BLUEPRINT_VERSION, isBlueprintFile, normalizeBlueprintFile } from './storageSchema'
import { downloadText } from '../export/download'
import { sanitizeFilename, timestampFilename } from '../../lib/format'

export function serializeToFile(state: DocumentState): SerializedDocument {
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

/** Download the current document as a `.blueprint` JSON file. */
export function saveBlueprintFile(state: DocumentState, title = 'blueprint'): void {
  const file = serializeToFile(state)
  downloadText(JSON.stringify(file, null, 2), timestampFilename(sanitizeFilename(title), 'blueprint'), 'application/json')
}

/** Read + validate a `.blueprint` file picked by the user. */
export function readBlueprintFile(file: File): Promise<SerializedDocument> {
  return file.text().then((text) => {
    const parsed: unknown = JSON.parse(text)
    if (!isBlueprintFile(parsed)) {
      throw new Error('This file is not a valid .blueprint document.')
    }
    return normalizeBlueprintFile(parsed)
  })
}