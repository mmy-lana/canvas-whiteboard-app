import { useEffect, useRef } from 'react'
import type { Frame } from '../types/document'
import { useWhiteboard } from '../state/WhiteboardContext'
import { getTheme } from '../domain/themes/themes'
import { bboxOf } from '../domain/shapes/shapeGeometry'
import { rectsIntersect } from '../lib/geometry'

export interface FrameThumbProps {
  frame: Frame
  index: number
  active: boolean
  onSelect(): void
}

const THUMB_W = 96
const THUMB_H = 60

/** Mini canvas preview of a frame's contents. */
export function FrameThumb({ frame, index, active, onSelect }: FrameThumbProps) {
  const { state } = useWhiteboard()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const theme = getTheme(state.theme)
    const dpr = 2
    canvas.width = THUMB_W * dpr
    canvas.height = THUMB_H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = theme.canvasBg
    ctx.fillRect(0, 0, THUMB_W, THUMB_H)

    const scale = Math.min(THUMB_W / frame.w, THUMB_H / frame.h) * 0.92
    const offsetX = (THUMB_W - frame.w * scale) / 2
    const offsetY = (THUMB_H - frame.h * scale) / 2

    ctx.save()
    ctx.translate(offsetX, offsetY)
    ctx.scale(scale, scale)
    for (const shape of state.shapes) {
      const b = bboxOf(shape)
      if (!rectsIntersect(b, { x: frame.x, y: frame.y, w: frame.w, h: frame.h })) continue
      ctx.strokeStyle = theme.defaultStroke
      ctx.lineWidth = 2 / scale
      ctx.strokeRect(b.x, b.y, b.w, b.h)
    }
    ctx.strokeStyle = theme.frameStroke
    ctx.lineWidth = 2 / scale
    ctx.strokeRect(frame.x, frame.y, frame.w, frame.h)
    ctx.restore()
  }, [frame, state.shapes, state.theme])

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Frame ${index + 1}: ${frame.title || 'Untitled'}`}
      aria-current={active ? 'true' : undefined}
      className={
        'shrink-0 overflow-hidden rounded-lg border-2 transition-colors duration-150 ' +
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
        (active ? 'border-accent' : 'border-edge hover:border-edge-strong')
      }
    >
      <canvas ref={canvasRef} width={THUMB_W * 2} height={THUMB_H * 2} className="block h-[60px] w-[96px]" />
    </button>
  )
}