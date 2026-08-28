import { useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { selectedShapes } from '../state/selectors'
import { isBboxShape, isText } from '../lib/classify'
import { clamp, deg2rad, rad2deg } from '../lib/math'
import { StrokeWidthControl } from './StrokeWidthControl'
import { ColorPalette } from './ColorPalette'
import { LineStyleControl } from './LineStyleControl'
import { FillControl } from './FillControl'
import { FontSizeControl } from './FontSizeControl'
import { measureText, wrapLines } from '../domain/shapes/textLayout'
import type { BboxShape, Shape, TextShape } from '../types/shapes'

const FILLABLE_TOOLS: ReadonlySet<string> = new Set(['rect', 'ellipse', 'diamond', 'stamp'])

type BboxField = 'x' | 'y' | 'w' | 'h' | 'rotation'

/** Build an UPDATE_SHAPES patch for one dimension/position/rotation field. */
function patchFor(field: BboxField, value: number): Partial<BboxShape> {
  switch (field) {
    case 'x':
      return { x: value }
    case 'y':
      return { y: value }
    case 'w':
      return { w: Math.max(1, value) }
    case 'h':
      return { h: Math.max(1, value) }
    case 'rotation':
      return { rotation: deg2rad(clamp(value, 0, 360)) }
  }
}

/** Rotation (radians) → degrees in 0..360 for display. */
function angleDeg(radians: number): number {
  return ((Math.round(rad2deg(radians)) % 360) + 360) % 360
}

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

/** Re-measure a text shape for new text content at its existing fontSize. */
function rewriteText(shape: TextShape, text: string): TextShape {
  const ctx = getScratch()
  const measured = measureText(ctx, text, shape.fontSize)
  const maxWidth = Math.max(40, measured.width)
  const lines = wrapLines(ctx, text, maxWidth, shape.fontSize)
  return {
    ...shape,
    text,
    w: maxWidth,
    h: Math.max(measured.height, lines.length * shape.fontSize * 1.25),
  }
}

interface NumFieldProps {
  label: string
  value: number
  min?: number
  max?: number
  onChange(value: number): void
  onCommit(value: number): void
}

/** Compact numeric input: live onChange while typing, clamped commit on blur/Enter. */
function NumField({ label, value, min, max, onChange, onCommit }: NumFieldProps) {
  const [raw, setRaw] = useState<string | null>(null)

  const commit = () => {
    if (raw === null) return
    const trimmed = raw.trim()
    setRaw(null)
    if (trimmed === '') return
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) return
    let next = parsed
    if (min !== undefined) next = Math.max(min, next)
    if (max !== undefined) next = Math.min(max, next)
    onCommit(next)
  }

  return (
    <label className="flex items-center gap-1">
      <span className="text-xs text-ink-muted">{label}</span>
      <input
        type="number"
        value={raw ?? String(value)}
        onChange={(e) => {
          const next = e.target.value
          setRaw(next)
          const parsed = Number(next)
          if (next.trim() !== '' && Number.isFinite(parsed)) {
            let clamped = parsed
            if (min !== undefined) clamped = Math.max(min, clamped)
            if (max !== undefined) clamped = Math.min(max, clamped)
            onChange(clamped)
          }
        }}
        onBlur={commit}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          e.stopPropagation()
          if (e.key === 'Enter') commit()
        }}
        onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => e.stopPropagation()}
        onPointerDown={(e: PointerEvent<HTMLInputElement>) => e.stopPropagation()}
        aria-label={label}
        className="h-6 w-14 rounded-md border border-edge bg-hover px-1 text-right text-xs tabular-nums text-ink-muted focus:border-accent focus:outline-none"
      />
    </label>
  )
}

interface TextContentFieldProps {
  shape: TextShape
  onChange(shape: TextShape): void
  onCommit(shape: TextShape): void
}

/** Live text-content editor: re-measures on every keystroke, commits on blur/Enter. */
function TextContentField({ shape, onChange, onCommit }: TextContentFieldProps) {
  const [raw, setRaw] = useState<string | null>(null)

  const commit = () => {
    if (raw === null) return
    setRaw(null)
    onCommit(rewriteText(shape, raw))
  }

  return (
    <label className="flex items-center gap-2">
      <span className="shrink-0 text-xs text-ink-muted">Text</span>
      <input
        type="text"
        value={raw ?? shape.text}
        onChange={(e) => {
          const text = e.target.value
          setRaw(text)
          onChange(rewriteText(shape, text))
        }}
        onBlur={commit}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          e.stopPropagation()
          if (e.key === 'Enter') commit()
        }}
        onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => e.stopPropagation()}
        onPointerDown={(e: PointerEvent<HTMLInputElement>) => e.stopPropagation()}
        aria-label="Shape text"
        className="h-6 w-36 rounded-md border border-edge bg-hover px-1.5 text-xs text-ink focus:border-accent focus:outline-none"
      />
    </label>
  )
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
  const singleBbox = selection.length === 1 && isBboxShape(selection[0]) ? selection[0] : null

  const setStyle = (patch: Partial<typeof style>) => dispatch({ type: 'SET_STYLE', patch })

  /** Dispatch a single selected shape with an x/y/w/h/rotation patch (history flag controls undo stack). */
  const commitShape = (shape: BboxShape, patch: Partial<BboxShape>, history: boolean) => {
    const next = { ...shape, ...patch } as Shape
    dispatch({ type: 'UPDATE_SHAPES', shapes: [next], select: [shape.id], history })
  }

  const updateBbox = (shape: BboxShape, field: BboxField, value: number, history: boolean) => {
    commitShape(shape, patchFor(field, value), history)
  }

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
    <div
      className="pointer-events-auto flex flex-wrap items-center gap-x-5 gap-y-3"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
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
        <>
          <FillControl
            filled={style.fill !== 'none' && style.fill !== ''}
            onChange={(filled) => setStyle({ fill: filled ? style.stroke : 'none' })}
          />
          {style.fill !== 'none' && style.fill !== '' && (
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 text-xs text-ink-muted">Fill</span>
              <ColorPalette value={style.fill} onChange={(fill) => setStyle({ fill })} />
            </div>
          )}
        </>
      )}
      {selection.length === 1 && selectedText && (
        <TextContentField
          key={selectedText.id}
          shape={selectedText}
          onChange={(shape) => commitShape(shape, {}, false)}
          onCommit={(shape) => commitShape(shape, {}, true)}
        />
      )}
      {selection.length === 1 && singleBbox && (
        <div key={singleBbox.id} className="flex items-center gap-2 rounded-lg border border-edge bg-hover p-1">
          <NumField
            label="W"
            value={singleBbox.w}
            min={1}
            onChange={(v) => updateBbox(singleBbox, 'w', v, false)}
            onCommit={(v) => updateBbox(singleBbox, 'w', v, true)}
          />
          <NumField
            label="H"
            value={singleBbox.h}
            min={1}
            onChange={(v) => updateBbox(singleBbox, 'h', v, false)}
            onCommit={(v) => updateBbox(singleBbox, 'h', v, true)}
          />
          <NumField
            label="X"
            value={singleBbox.x}
            onChange={(v) => updateBbox(singleBbox, 'x', v, false)}
            onCommit={(v) => updateBbox(singleBbox, 'x', v, true)}
          />
          <NumField
            label="Y"
            value={singleBbox.y}
            onChange={(v) => updateBbox(singleBbox, 'y', v, false)}
            onCommit={(v) => updateBbox(singleBbox, 'y', v, true)}
          />
          <NumField
            label="Angle"
            value={angleDeg(singleBbox.rotation)}
            min={0}
            max={360}
            onChange={(v) => updateBbox(singleBbox, 'rotation', v, false)}
            onCommit={(v) => updateBbox(singleBbox, 'rotation', v, true)}
          />
        </div>
      )}
    </div>
  )
}