import type { DragEvent } from 'react'
import type { StampKind, StampShape } from '../types/shapes'
import type { StampDef } from '../domain/stamps/stampCatalog'
import { useWhiteboard } from '../state/WhiteboardContext'
import { getTheme } from '../domain/themes/themes'
import { stampToSvg } from '../domain/stamps/stampSvg'

export interface StampCardProps {
  def: StampDef
  onPlace(kind: StampKind): void
}

function previewSvg(def: StampDef): string {
  const theme = getTheme('navy')
  const shape: StampShape = {
    id: `preview-${def.kind}`,
    type: 'stamp',
    rotation: 0,
    style: { stroke: theme.defaultStroke, fill: 'none', strokeWidth: 2, dash: 'solid', opacity: 1 },
    kind: def.kind,
    x: 0,
    y: 0,
    w: def.defaultWidth,
    h: def.defaultHeight,
  }
  return `<svg viewBox="0 0 ${def.defaultWidth} ${def.defaultHeight}" width="100%" height="100%" role="img" aria-label="${def.name}">${stampToSvg(shape, theme)}</svg>`
}

/** Draggable stamp preview card (HTML5 drag source + tap-to-place). */
export function StampCard({ def, onPlace }: StampCardProps) {
  const { dispatch } = useWhiteboard()

  const onDragStart = (e: DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('application/x-blueprint-stamp', def.kind)
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onClick={() => {
        // Tap-to-place (touch-first behavior); drag covers desktop.
        onPlace(def.kind)
        dispatch({ type: 'SET_UI', patch: { stampsOpen: false } })
      }}
      className="group flex cursor-grab touch-manipulation flex-col items-center gap-2 rounded-xl border border-edge bg-hover/50 p-3 transition-colors duration-150 hover:border-edge-strong hover:bg-hover active:cursor-grabbing"
      title={`${def.name} — drag onto canvas`}
    >
      <div className="h-14 w-24 text-ink-muted transition-colors group-hover:text-ink" dangerouslySetInnerHTML={{ __html: previewSvg(def) }} />
      <span className="text-xs font-medium text-ink-muted group-hover:text-ink">{def.name}</span>
    </div>
  )
}