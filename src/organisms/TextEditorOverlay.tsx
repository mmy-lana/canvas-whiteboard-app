import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { bboxOf } from '../domain/shapes/shapeGeometry'
import { boundsToScreen } from '../lib/transform'
import { getTheme } from '../domain/themes/themes'
import type { TextShape } from '../types/shapes'

interface EditorRect {
  left: number
  top: number
  width: number
  height: number
}

/**
 * In-canvas <textarea> for text shapes (native caret/IME/a11y, not canvas-rendered).
 * The inner editor is keyed by shape id so its state re-initializes when the
 * target text shape changes; the screen rect is derived during render from the
 * shape bbox and camera, so it tracks pan/zoom without effects.
 */
export function TextEditorOverlay() {
  const { state, engine } = useWhiteboard()
  const editingId = state.ui.editingTextId
  if (!editingId) return null
  // Draft shapes live in the transient (not yet in state.shapes); re-edited
  // existing shapes fall back to the committed shape list.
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
  const screen = boundsToScreen(bboxOf(shape), state.camera)
  const screenFontSize = Math.max(12, shape.fontSize * zoom)
  const screenLineHeight = screenFontSize * 1.25

  const rect: EditorRect = {
    left: screen.x - 4,
    top: screen.y - 4,
    width: Math.max(screen.w + 24, 140),
    height: Math.max(screen.h + 8, screenLineHeight + 12),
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
        className="pointer-events-auto h-full w-full resize-none overflow-visible rounded-md border border-accent bg-panel-solid px-1.5 py-1 text-left align-top shadow-lg outline-none"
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