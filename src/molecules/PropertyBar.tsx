import { useWhiteboard } from '../state/WhiteboardContext'
import { selectedShapes } from '../state/selectors'
import { isBboxShape, isText } from '../lib/classify'
import { StrokeWidthControl } from './StrokeWidthControl'
import { ColorPalette } from './ColorPalette'
import { LineStyleControl } from './LineStyleControl'
import { FillControl } from './FillControl'
import { FontSizeControl } from './FontSizeControl'
import { measureText, wrapLines } from '../domain/shapes/textLayout'
import type { TextShape } from '../types/shapes'

const FILLABLE_TOOLS: ReadonlySet<string> = new Set(['rect', 'ellipse', 'diamond', 'stamp'])

let scratchCtx: CanvasRenderingContext2D | null = null
function getScratch(): CanvasRenderingContext2D | null {
  if (scratchCtx) return scratchCtx
  if (typeof document !== 'undefined') {
    scratchCtx = document.createElement('canvas').getContext('2d')
  }
  return scratchCtx
}

/** Re-measure a text shape for a new font size so wrapping/bounds stay accurate. */
function resizedText(shape: TextShape, fontSize: number): TextShape {
  const ctx = getScratch()
  const measured = measureText(ctx, shape.text, fontSize)
  const maxWidth = Math.max(40, measured.width)
  const lines = wrapLines(ctx, shape.text, maxWidth, fontSize)
  return {
    ...shape,
    fontSize,
    w: maxWidth,
    h: Math.max(measured.height, lines.length * fontSize * 1.25),
  }
}

/** Contextual style controls bound to the selection (or the active tool default). */
export function PropertyBar() {
  const { state, dispatch } = useWhiteboard()
  const selection = selectedShapes(state)
  const hasSelection = selection.length > 0
  const style = hasSelection ? selection[0].style : state.currentStyle
  const canFill = hasSelection ? selection.some((s) => isBboxShape(s)) : FILLABLE_TOOLS.has(state.tool)

  const selectedText = hasSelection && isText(selection[0]) ? selection[0] : null
  const showFontSize = selectedText !== null || state.tool === 'text'

  const setStyle = (patch: Partial<typeof style>) => dispatch({ type: 'SET_STYLE', patch })

  const setFontSize = (fontSize: number) => {
    if (selectedText) {
      dispatch({
        type: 'UPDATE_SHAPES',
        shapes: [resizedText(selectedText, fontSize)],
        select: [selectedText.id],
        history: false,
      })
    } else {
      setStyle({ fontSize })
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <div className="flex min-w-40 flex-1 items-center gap-3">
        <label className="shrink-0 text-xs text-ink-muted">Stroke</label>
        <StrokeWidthControl value={style.strokeWidth} onChange={(v) => setStyle({ strokeWidth: v })} />
      </div>
      <ColorPalette value={style.stroke} onChange={(stroke) => setStyle({ stroke })} />
      {showFontSize && (
        <div className="flex min-w-40 items-center gap-3">
          <label className="shrink-0 text-xs text-ink-muted">Font</label>
          <FontSizeControl value={selectedText ? selectedText.fontSize : (state.currentStyle.fontSize ?? 18)} onChange={setFontSize} />
        </div>
      )}
      <LineStyleControl value={style.dash} onChange={(dash) => setStyle({ dash })} />
      {canFill && (
        <FillControl
          filled={style.fill !== 'none' && style.fill !== ''}
          onChange={(filled) => setStyle({ fill: filled ? style.stroke : 'none' })}
        />
      )}
    </div>
  )
}
