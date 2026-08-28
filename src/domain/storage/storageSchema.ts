import type { SerializedDocument } from '../../types/document'
import { sanitizeShape } from '../shapes/shapeSerializer'

export const BLUEPRINT_VERSION = 1
export const BLUEPRINT_APP_ID = 'blueprint'

export type { SerializedDocument }

export function isBlueprintFile(data: unknown): data is SerializedDocument {
  if (typeof data !== 'object' || data === null) return false
  const d = data as Record<string, unknown>
  if (d.app !== BLUEPRINT_APP_ID) return false
  if (typeof d.version !== 'number') return false
  if (!Array.isArray(d.shapes)) return false
  if (typeof d.savedAt !== 'string') return false
  const theme = d.theme
  if (theme !== 'navy' && theme !== 'chalk' && theme !== 'grid') return false
  const camera = d.camera as Record<string, unknown> | undefined
  if (typeof camera?.x !== 'number' || typeof camera?.y !== 'number' || typeof camera?.zoom !== 'number') {
    return false
  }
  const grid = d.grid as Record<string, unknown> | undefined
  if (typeof grid?.type !== 'string' || typeof grid?.size !== 'number') return false
  return true
}

/** Coerce an arbitrary object into a valid BlueprintFile (drop invalid shapes). */
export function normalizeBlueprintFile(data: unknown): SerializedDocument {
  const d = (data ?? {}) as Record<string, unknown>
  const shapes = Array.isArray(d.shapes)
    ? d.shapes.map(sanitizeShape).filter((s): s is NonNullable<typeof s> => s !== null)
    : []
  const theme = d.theme === 'chalk' || d.theme === 'grid' ? d.theme : 'navy'
  const cameraRaw = (d.camera ?? {}) as Record<string, unknown>
  const gridRaw = (d.grid ?? {}) as Record<string, unknown>
  return {
    app: BLUEPRINT_APP_ID,
    version: BLUEPRINT_VERSION,
    savedAt: typeof d.savedAt === 'string' ? d.savedAt : new Date().toISOString(),
    theme,
    camera: {
      x: typeof cameraRaw.x === 'number' ? cameraRaw.x : 0,
      y: typeof cameraRaw.y === 'number' ? cameraRaw.y : 0,
      zoom: typeof cameraRaw.zoom === 'number' ? cameraRaw.zoom : 1,
    },
    grid: {
      type: gridRaw.type === 'dot' || gridRaw.type === 'isometric' ? gridRaw.type : 'square',
      size: typeof gridRaw.size === 'number' && gridRaw.size >= 4 ? gridRaw.size : 24,
      visible: gridRaw.visible !== false,
    },
    frames: Array.isArray(d.frames)
      ? d.frames
          .filter((f): f is Record<string, unknown> => {
            if (typeof f !== 'object' || f === null) return false
            return (
              typeof f.id === 'string' &&
              typeof f.x === 'number' &&
              typeof f.y === 'number' &&
              typeof f.w === 'number' &&
              typeof f.h === 'number'
            )
          })
          .map((f) => ({
            id: String(f.id),
            title: typeof f.title === 'string' ? f.title : 'Frame',
            x: Number(f.x),
            y: Number(f.y),
            w: Number(f.w),
            h: Number(f.h),
          }))
      : [],
    shapes,
  }
}