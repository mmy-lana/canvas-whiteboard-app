import { useWhiteboard } from '../state/WhiteboardContext'
import { formatZoom } from '../lib/format'
import { IconButton } from '../atoms/IconButton'
import { Tooltip } from '../atoms/Tooltip'
import { IconFit, IconReset, IconZoomIn, IconZoomOut } from '../atoms/icons'
import type { CameraControls } from '../hooks/useCameraControls'

export interface ZoomControlProps {
  controls: CameraControls
}

export function ZoomControl({ controls }: ZoomControlProps) {
  const { state } = useWhiteboard()
  const zoomLabel = formatZoom(state.camera.zoom)

  return (
    <div className="flex items-center gap-0.5">
      <Tooltip content="Zoom out">
        <IconButton label="Zoom out" size="sm" onClick={controls.zoomOut}>
          <IconZoomOut />
        </IconButton>
      </Tooltip>
      <span className="tabular-nums min-w-12 px-1 text-center text-xs text-ink-muted">{zoomLabel}</span>
      <Tooltip content="Zoom in">
        <IconButton label="Zoom in" size="sm" onClick={controls.zoomIn}>
          <IconZoomIn />
        </IconButton>
      </Tooltip>
      <Tooltip content="Fit to content (F)">
        <IconButton label="Fit to content" size="sm" onClick={controls.fit}>
          <IconFit />
        </IconButton>
      </Tooltip>
      <Tooltip content="Reset to 100% (0)">
        <IconButton label="Reset zoom" size="sm" onClick={controls.reset}>
          <IconReset />
        </IconButton>
      </Tooltip>
    </div>
  )
}