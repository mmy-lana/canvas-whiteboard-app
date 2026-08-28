import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { getTheme } from '../domain/themes/themes'
import { measureText } from '../domain/shapes/textLayout'
import type { TextShape } from '../types/shapes'

interface EditorRect {
  left: number
  top: number
  width: number
  height: number
}

let scratchCtx: CanvasRenderingContext2D | null = null
function getScratch(): CanvasRenderingContext2D | null {
  if (scratchCtx) return scratchCtx
  if (typeof document !== 'undefined') {
    scratchCtx = document.createElement('canvas').getContext('2d')
  }
  return scratchCtx
}

/**
 * In-canvas <textarea> for text shapes (native caret/IME/a11y, not canvas-rendered).
 * The inner editor dynamically auto-resizes width and height as the user types.
 */
export function TextEditorOverlay() {
  const { state, engine } = useWhiteboard()
  const editingId = state.ui.editingTextId
  if (!editingId) return null
  const draft = engine.transient.editingText?.shape
  const shape = draft?.id === editingId ? draft : state.shapes.find((s) => s.id === editingId)
  if (!shape || shape.type !== 'text') return null
  return <TextEditor key={shape.id} shape={shape} />
}

function TextEditor({ shape }: { shape: TextShape }) {
  const { state, engine } = useWhiteboard()
  const [value, setValue] = useState(shape.text)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const el = textareaRef.current
      if (el) {
        el.focus()
        el.setSelectionRange(el.value.length, el.value.length)
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [])

  const zoom = state.camera.zoom
  const screenFontSize = Math.max(12, shape.fontSize * zoom)

  // Dynamically compute bounding box dimensions from the live typed value
  const ctx = getScratch()
  const lines = (value || ' ').split('\n')
  let maxLineWidth = 0
  for (const line of lines) {
    const w = measureText(ctx, line || ' ', shape.fontSize).width
    if (w > maxLineWidth) maxLineWidth = w
  }
  const dynamicWorldW = Math.max(40, maxLineWidth)
  const dynamicWorldH = Math.max(shape.fontSize * 1.25, lines.length * shape.fontSize * 1.25)

  const screenW = dynamicWorldW * zoom
  const screenH = dynamicWorldH * zoom

  const rect: EditorRect = {
    left: (shape.x - state.camera.x) * zoom - 6,
    top: (shape.y - state.camera.y) * zoom - 6,
    width: screenW + 24,
    height: screenH + 16,
  }

  const commit = () => {
    engine.commitTextEdit(shape, value)
  }

  const cancel = () => {
    engine.closeTextEditor()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      e.stopPropagation()
      commit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      cancel()
    }
  }

  const theme = getTheme(state.theme)

  return (
    <div
      className="pointer-events-none absolute z-30"
      style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          engine.mirrorEditingTextValue(e.target.value)
        }}
        onBlur={commit}
        onKeyDown={onKeyDown}
        aria-label="Text content"
        spellCheck={false}
        autoCapitalize="sentences"
        autoCorrect="off"
        className="pointer-events-auto h-full w-full resize-none overflow-hidden whitespace-pre rounded-md border border-accent bg-panel-solid px-1.5 py-1 text-left align-top shadow-lg outline-none"
        style={{
          color: shape.style.stroke || theme.textColor,
          fontSize: `${screenFontSize}px`,
          fontWeight: 600,
          fontFamily: 'ui-sans-serif, system-ui, sans-serif',
          lineHeight: 1.25,
        }}
      />
    </div>
  )
}