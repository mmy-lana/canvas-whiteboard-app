import { useState } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { exportToSvg } from '../domain/export/exportSvg'
import { exportToRaster } from '../domain/export/exportPng'
import { downloadSvg, downloadBlob } from '../domain/export/download'
import { sanitizeFilename, timestampFilename } from '../lib/format'
import { Modal } from '../atoms/Modal'
import { Button } from '../atoms/Button'
import { Spinner } from '../atoms/Spinner'
import { SegmentedControl } from '../atoms/SegmentedControl'
import { Toggle } from '../atoms/Toggle'

type Format = 'svg' | 'png' | 'webp'
type Scale = 1 | 2 | 4

/** Export modal: SVG vector or PNG/WebP raster at 1×/2×/4×, optional grid. */
export function ExportDialog() {
  const { state, dispatch } = useWhiteboard()
  const [format, setFormat] = useState<Format>('svg')
  const [scale, setScale] = useState<Scale>(2)
  const [includeGrid, setIncludeGrid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const open = state.ui.exportOpen
  const close = () => dispatch({ type: 'SET_UI', patch: { exportOpen: false } })

  const doExport = async () => {
    setBusy(true)
    setError(null)
    const stem = sanitizeFilename('blueprint')
    try {
      if (format === 'svg') {
        const svg = exportToSvg(state.shapes, {
          themeId: state.theme,
          grid: includeGrid ? state.grid : undefined,
          title: 'Blueprint',
        })
        downloadSvg(svg, timestampFilename(stem, 'svg'))
      } else {
        const blob = await exportToRaster(state.shapes, {
          format: format === 'png' ? 'image/png' : 'image/webp',
          scale,
          includeGrid,
          themeId: state.theme,
          grid: state.grid,
          camera: state.camera,
        })
        downloadBlob(blob, timestampFilename(stem, format))
      }
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      title="Export Drawing"
      description="Vector SVG stays editable in Figma or Illustrator; PNG/WebP export is rasterized."
    >
      <fieldset className="space-y-4">
        <div>
          <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">Format</legend>
          <SegmentedControl<Format>
            value={format}
            ariaLabel="Export format"
            onChange={setFormat}
            options={[
              { value: 'svg', label: 'SVG' },
              { value: 'png', label: 'PNG' },
              { value: 'webp', label: 'WebP' },
            ]}
          />
        </div>

        <div>
          <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">Scale</legend>
          <SegmentedControl<Scale>
            value={scale}
            ariaLabel="Export scale"
            onChange={setScale}
            disabled={format === 'svg'}
            options={[
              { value: 1, label: '1×' },
              { value: 2, label: '2×' },
              { value: 4, label: '4×' },
            ]}
          />
        </div>

        <Toggle checked={includeGrid} onCheckedChange={setIncludeGrid} label="Include grid" />

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          {busy && <Spinner size={16} label="Exporting…" />}
          <Button variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" onClick={doExport} disabled={busy || state.shapes.length === 0}>
            Export {format.toUpperCase()}
          </Button>
        </div>
      </fieldset>
    </Modal>
  )
}