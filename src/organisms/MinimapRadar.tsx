import { useEffect, useRef } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { getTheme } from '../domain/themes/themes'
import { bboxOf } from '../domain/shapes/shapeGeometry'
import { unionBoundsMany } from '../lib/geometry'
import { drawShape } from '../domain/shapes/shapeRenderers'

const MAP_W = 180
const MAP_H = 120

interface Layout {
  scale: number
  offsetX: number
  offsetY: number
}

function computeLayout(bounds: { x: number; y: number; w: number; h: number }): Layout {
  const scale = Math.min(MAP_W / bounds.w, MAP_H / bounds.h) * 0.9
  const offsetX = (MAP_W - bounds.w * scale) / 2 - bounds.x * scale
  const offsetY = (MAP_H - bounds.h * scale) / 2 - bounds.y * scale
  return { scale, offsetX, offsetY }
}

/** Floating minimap radar: content overview + viewport rect + click-to-pan. */
export function MinimapRadar() {
  const { state, dispatch, engine } = useWhiteboard()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const layoutRef = useRef<Layout>({ scale: 0.2, offsetX: 0, offsetY: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const theme = getTheme(state.theme)
    const dpr = 2
    canvas.width = MAP_W * dpr
    canvas.height = MAP_H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = theme.canvasBg
    ctx.fillRect(0, 0, MAP_W, MAP_H)

    const vp = engine.getViewport()
    const vpWorld = {
      x: state.camera.x,
      y: state.camera.y,
      w: vp.width / state.camera.zoom,
      h: vp.height / state.camera.zoom,
    }
    const shapeBounds = unionBoundsMany(state.shapes.map((s) => bboxOf(s)))
    const fullBounds = shapeBounds
      ? {
          x: Math.min(shapeBounds.x, vpWorld.x),
          y: Math.min(shapeBounds.y, vpWorld.y),
          w: Math.max(shapeBounds.x + shapeBounds.w, vpWorld.x + vpWorld.w) - Math.min(shapeBounds.x, vpWorld.x),
          h: Math.max(shapeBounds.y + shapeBounds.h, vpWorld.y + vpWorld.h) - Math.min(shapeBounds.y, vpWorld.y),
        }
      : vpWorld

    const layout = computeLayout(fullBounds)
    layoutRef.current = layout

    ctx.save()
    ctx.translate(layout.offsetX, layout.offsetY)
    ctx.scale(layout.scale, layout.scale)
    for (const shape of state.shapes) {
      drawShape(ctx, shape, theme)
    }
    for (const frame of state.frames) {
      ctx.strokeStyle = theme.frameStroke
      ctx.lineWidth = 2 / layout.scale
      ctx.strokeRect(frame.x, frame.y, frame.w, frame.h)
    }
    // Viewport camera boundary
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 2 / layout.scale
    ctx.strokeRect(vpWorld.x, vpWorld.y, vpWorld.w, vpWorld.h)
    ctx.restore()
  }, [state.shapes, state.frames, state.camera, state.theme, engine])

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * MAP_W
    const py = ((e.clientY - rect.top) / rect.height) * MAP_H
    const world = { x: (px - layoutRef.current.offsetX) / layoutRef.current.scale, y: (py - layoutRef.current.offsetY) / layoutRef.current.scale }
    const vp = engine.getViewport()
    dispatch({ type: 'SET_CAMERA', camera: { x: world.x - vp.width / 2, y: world.y - vp.height / 2, zoom: state.camera.zoom } })
    engine.requestRender()
  }

  return (
    <div className="glass-panel pointer-events-none fixed bottom-4 right-4 z-10 hidden overflow-hidden rounded-xl p-1.5 shadow-xl md:block">
      <h2 className="sr-only">Minimap</h2>
      <canvas
        ref={canvasRef}
        width={MAP_W * 2}
        height={MAP_H * 2}
        className="pointer-events-auto block h-[120px] w-[180px] cursor-pointer rounded-lg"
        onPointerDown={onPointerDown}
        aria-label="Minimap overview — click to pan"
      />
    </div>
  )
}