import type { GridConfig, ThemeId } from '../../types/document'
import type { Shape } from '../../types/shapes'
import { drawShape } from '../shapes/shapeRenderers'
import { exportViewBox } from './exportBounds'
import { getTheme } from '../themes/themes'
import { renderGridCache } from '../canvas/gridRenderer'
import type { Viewport } from '../../types/document'

export type RasterFormat = 'image/png' | 'image/webp'
export type RasterScale = 1 | 2 | 4

export interface RasterExportOptions {
  format: RasterFormat
  scale: RasterScale
  includeGrid: boolean
  themeId: ThemeId
  grid: GridConfig
  camera: { x: number; y: number; zoom: number }
}

/** Render the scene to an offscreen canvas at `scale × dpr` and return a blob. */
export async function exportToRaster(shapes: Shape[], options: RasterExportOptions): Promise<Blob> {
  const theme = getTheme(options.themeId)
  const viewBox = exportViewBox(shapes, 48)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const pixelScale = options.scale * dpr
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(viewBox.w * pixelScale))
  canvas.height = Math.max(1, Math.round(viewBox.h * pixelScale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context is unavailable.')

  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0)
  ctx.fillStyle = theme.canvasBg
  ctx.fillRect(0, 0, viewBox.w, viewBox.h)

  if (options.includeGrid) {
    const gridViewport: Viewport = {
      width: Math.round(viewBox.w),
      height: Math.round(viewBox.h),
      dpr: pixelScale,
    }
    const gridCamera = {
      x: viewBox.x,
      y: viewBox.y,
      zoom: 1,
    }
    const cache = renderGridCache({ theme, grid: options.grid, camera: gridCamera, viewport: gridViewport })
    ctx.drawImage(cache, 0, 0, viewBox.w, viewBox.h)
  }

  // World-to-export transform: viewBox origin maps to the padding origin.
  ctx.setTransform(pixelScale, 0, 0, pixelScale, -viewBox.x * pixelScale, -viewBox.y * pixelScale)
  for (const shape of shapes) {
    drawShape(ctx, shape, theme)
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Raster export failed to produce a blob.'))
      },
      options.format,
      0.95,
    )
  })
}