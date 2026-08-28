import { useRef, useState } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { isDirty } from '../state/selectors'
import { saveBlueprintFile, readBlueprintFile } from '../domain/storage/blueprintFile'
import { clearAutosave } from '../domain/storage/autosave'
import { sanitizeFilename } from '../lib/format'
import { Modal } from '../atoms/Modal'
import { Button } from '../atoms/Button'
import { Badge } from '../atoms/Badge'

/** Save / load `.blueprint` files, new document, and autosave status. */
export function SaveLoadDialog() {
  const { state, dispatch } = useWhiteboard()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const open = state.ui.saveLoadOpen
  const close = () => dispatch({ type: 'SET_UI', patch: { saveLoadOpen: false } })
  const dirty = isDirty(state)

  const save = () => {
    saveBlueprintFile(state, sanitizeFilename('blueprint'))
    dispatch({ type: 'MARK_SAVED' })
    dispatch({ type: 'SHOW_TOAST', message: 'Saved .blueprint file' })
    close()
  }

  const onFileChosen = async (file: File | null) => {
    if (!file) return
    setError(null)
    try {
      const doc = await readBlueprintFile(file)
      dispatch({ type: 'LOAD_DOCUMENT', payload: doc })
      dispatch({ type: 'SHOW_TOAST', message: `Loaded ${file.name}` })
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that file.')
    }
  }

  const newDocument = () => {
    const proceed = !dirty || window.confirm('Discard unsaved changes and start a new drawing?')
    if (!proceed) return
    clearAutosave()
    dispatch({ type: 'NEW_DOCUMENT' })
    dispatch({ type: 'SHOW_TOAST', message: 'New drawing started' })
    close()
  }

  return (
    <Modal open={open} onOpenChange={(next) => { if (!next) close() }} title="Save & Load" description="Your drawing is stored as a portable .blueprint JSON file.">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge tone={dirty ? 'danger' : 'default'}>{dirty ? 'Unsaved changes' : 'Up to date'}</Badge>
          <span className="text-xs text-ink-muted">Autosave runs every 500 ms in this browser.</span>
        </div>

        <div className="grid gap-2">
          <Button variant="primary" onClick={save} disabled={state.shapes.length === 0 && state.frames.length === 0}>
            Save .blueprint
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            Load .blueprint…
          </Button>
          <Button variant="ghost" onClick={newDocument}>
            New Drawing
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".blueprint,application/json"
          aria-label="Load .blueprint file"
          className="hidden"
          onChange={(e) => {
            void onFileChosen(e.target.files?.[0] ?? null)
            e.target.value = ''
          }}
        />

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}