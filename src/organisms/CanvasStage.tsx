import { useCallback, useRef } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { useResizeObserver } from '../hooks/useResizeObserver'
import { TextEditorOverlay } from './TextEditorOverlay'

export interface CanvasStageProps {
  interacting: boolean
  onInteractionChange(interacting: boolean): void
}

/** Full-bleed canvas element + pointer/resize wiring + text editing overlay. */
export function CanvasStage({ onInteractionChange }: CanvasStageProps) {
  const { engine } = useWhiteboard()
  const containerRef = useRef<HTMLDivElement>(null)

  useResizeObserver(containerRef, () => engine.syncViewport())

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      onInteractionChange(true)
      engine.handlePointerDown(e)
    },
    [engine, onInteractionChange],
  )

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      onInteractionChange(false)
      engine.handlePointerUp(e)
    },
    [engine, onInteractionChange],
  )

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      <canvas
        ref={(el) => engine.registerCanvas(el)}
        className="absolute inset-0 h-full w-full touch-none no-select"
        aria-label="Drawing canvas"
        role="application"
        onPointerDown={onPointerDown}
        onPointerMove={engine.handlePointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={engine.handlePointerCancel}
        onDoubleClick={engine.handleDoubleClick}
        onDragOver={engine.handleDragOver}
        onDrop={engine.handleDrop}
      />
      <TextEditorOverlay />
    </div>
  )
}