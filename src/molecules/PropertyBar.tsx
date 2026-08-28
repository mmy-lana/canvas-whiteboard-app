import { useWhiteboard } from '../state/WhiteboardContext'
import { selectedShapes } from '../state/selectors'
import { isBboxShape } from '../lib/classify'
import { StrokeWidthControl } from './StrokeWidthControl'
import { ColorPalette } from './ColorPalette'
import { LineStyleControl } from './LineStyleControl'
import { FillControl } from './FillControl'

const FILLABLE_TOOLS: ReadonlySet<string> = new Set(['rect', 'ellipse', 'diamond', 'stamp'])

/** Contextual style controls bound to the selection (or the active tool default). */
export function PropertyBar() {
  const { state, dispatch } = useWhiteboard()
  const selection = selectedShapes(state)
  const hasSelection = selection.length > 0
  const style = hasSelection ? selection[0].style : state.currentStyle
  const canFill = hasSelection ? selection.some((s) => isBboxShape(s)) : FILLABLE_TOOLS.has(state.tool)

  const setStyle = (patch: Partial<typeof style>) => dispatch({ type: 'SET_STYLE', patch })

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <div className="flex min-w-40 flex-1 items-center gap-3">
        <label className="shrink-0 text-xs text-ink-muted">Stroke</label>
        <StrokeWidthControl value={style.strokeWidth} onChange={(v) => setStyle({ strokeWidth: v })} />
      </div>
      <ColorPalette value={style.stroke} onChange={(stroke) => setStyle({ stroke })} />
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