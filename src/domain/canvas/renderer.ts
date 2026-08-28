import type { Camera, Frame, GridConfig, ToolId, Viewport } from '../../types/document'
import type { Shape } from '../../types/shapes'
import type { MutableTransient } from '../../types/tools'
import { applyCameraToCtx } from '../../lib/transform'
import { drawShape } from '../shapes/shapeRenderers'
import { drawOverlay, type OverlayOptions } from './overlayRenderer'
import type { Theme } from '../themes/themeTypes'

export interface SceneRenderInput {
  ctx: CanvasRenderingContext2D
  theme: Theme
  grid: GridConfig
  camera: Camera
  viewport: Viewport
  shapes: Shape[]
  frames: Frame[]
  selectedIds: string[]
  transient: MutableTransient
  tool: ToolId
  gridCache: HTMLCanvasElement | null
  presentFrameId: string | null
}

function drawFrames(
  ctx: CanvasRenderingContext2D,
  frames: Frame[],
  theme: Theme,
  presentFrameId: string | null,
): void {
  for (const frame of frames) {
    const isPresent = frame.id === presentFrameId
    ctx.save()
    ctx.fillStyle = theme.frameFill
    ctx.strokeStyle = isPresent ? theme.selection : theme.frameStroke
    ctx.lineWidth = isPresent ? 2 : 1
    ctx.setLineDash(isPresent ? [] : [8, 6])
    ctx.fillRect(frame.x, frame.y, frame.w, frame.h)
    ctx.strokeRect(frame.x, frame.y, frame.w, frame.h)
    ctx.setLineDash([])
    if (frame.title) {
      ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'
      ctx.fillStyle = theme.uiTextMuted
      ctx.textBaseline = 'top'
      ctx.fillText(frame.title, frame.x + 8, frame.y + 8)
    }
    ctx.restore()
  }
}

/** Single-frame orchestration: bg → cached grid → shapes → frames → overlay. */
export function renderScene(input: SceneRenderInput): void {
  const { ctx, theme, grid, camera, viewport, shapes, frames, selectedIds, transient, tool, gridCache } =
    input
  const dpr = viewport.dpr

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = theme.canvasBg
  ctx.fillRect(0, 0, viewport.width, viewport.height)

  if (grid.visible && gridCache) {
    ctx.drawImage(gridCache, 0, 0, viewport.width, viewport.height)
  }

  applyCameraToCtx(ctx, camera, dpr)

  for (const shape of shapes) {
    if (transient.editingText && transient.editingText.shape.id === shape.id) {
      continue
    }
    drawShape(ctx, shape, theme)
  }

  if (frames.length > 0) {
    drawFrames(ctx, frames, theme, input.presentFrameId)
  }

  const overlay: OverlayOptions = {
    ctx,
    theme,
    camera,
    viewport,
    shapes,
    selectedIds,
    transient,
    tool,
  }
  drawOverlay(overlay)
}