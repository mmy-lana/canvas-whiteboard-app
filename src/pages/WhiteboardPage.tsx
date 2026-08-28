import { useCallback, useEffect, useState } from 'react'
import { useWhiteboard } from '../state/WhiteboardContext'
import { isDirty } from '../state/selectors'
import { CanvasStage } from '../organisms/CanvasStage'
import { TopBar } from '../organisms/TopBar'
import { ToolDock } from '../organisms/ToolDock'
import { PropertiesPanel } from '../organisms/PropertiesPanel'
import { StampLibrary } from '../organisms/StampLibrary'
import { MinimapRadar } from '../organisms/MinimapRadar'
import { FrameNavigator } from '../organisms/FrameNavigator'
import { ExportDialog } from '../organisms/ExportDialog'
import { SaveLoadDialog } from '../organisms/SaveLoadDialog'
import { HelpOverlay } from '../organisms/HelpOverlay'

/** Compose the full whiteboard: canvas + floating glass toolbars + dialogs. */
export function WhiteboardPage() {
  const { state, dispatch } = useWhiteboard()
  const [interacting, setInteracting] = useState(false)

  const onInteractionChange = useCallback((value: boolean) => setInteracting(value), [])

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty(state)) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [state])

  // Auto-dismiss the non-blocking toast.
  useEffect(() => {
    if (!state.ui.toast) return
    const timer = window.setTimeout(() => dispatch({ type: 'DISMISS_TOAST' }), 4000)
    return () => window.clearTimeout(timer)
  }, [state.ui.toast, dispatch])

  const presenting = state.presenting

  return (
    <div className="fixed inset-0 overflow-hidden">
      <CanvasStage interacting={interacting} onInteractionChange={onInteractionChange} />

      {!presenting && (
        <>
          <TopBar interacting={interacting} />
          <ToolDock interacting={interacting} />
          <PropertiesPanel interacting={interacting} />
          <StampLibrary interacting={interacting} />
          <MinimapRadar />
        </>
      )}

      {presenting && <FrameNavigator />}

      <ExportDialog />
      <SaveLoadDialog />
      <HelpOverlay />

      <div aria-live="polite" className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2">
        {state.ui.toast && (
          <div className="glass-strong rounded-xl px-4 py-2 text-sm text-ink shadow-2xl">{state.ui.toast.message}</div>
        )}
      </div>
    </div>
  )
}