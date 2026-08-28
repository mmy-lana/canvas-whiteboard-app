import type { StampKind } from '../types/shapes'
import { useWhiteboard } from '../state/WhiteboardContext'
import { STAMP_CATALOG } from '../domain/stamps/stampCatalog'
import { StampCard } from '../molecules/StampCard'
import { IconButton } from '../atoms/IconButton'
import { Sheet } from '../atoms/Sheet'
import { IconStamp } from '../atoms/icons'
import { toolbarScaleClass } from '../molecules/toolbarScale'

export interface StampLibraryProps {
  interacting: boolean
}

/** Stamps: right floating panel ≥lg, bottom Sheet <lg. Drag (or tap) to place. */
export function StampLibrary({ interacting }: StampLibraryProps) {
  const { state, dispatch, engine } = useWhiteboard()

  const place = (kind: StampKind) => {
    const vp = engine.getViewport()
    engine.placeStampAtScreen(kind, vp.width / 2, vp.height / 2)
    // Tap-to-place only fires from the mobile sheet; close it after placing.
    if (window.innerWidth < 1024) {
      dispatch({ type: 'SET_UI', patch: { stampsOpen: false } })
    }
  }

  const architecture = STAMP_CATALOG.filter((def) => def.category === 'architecture')
  const ui = STAMP_CATALOG.filter((def) => def.category === 'ui')

  const grid = (defs: typeof STAMP_CATALOG) => (
    <div className="grid grid-cols-2 gap-2">
      {defs.map((def) => (
        <StampCard key={def.kind} def={def} onPlace={place} />
      ))}
    </div>
  )

  return (
    <>
      {/* Desktop: floating right panel */}
      <aside
        inert={interacting}
        className={`glass-panel pointer-events-none fixed right-4 top-1/2 z-20 hidden -translate-y-1/2 rounded-2xl p-3 shadow-xl lg:block ${toolbarScaleClass(state.ui.uiScale)} origin-right ${state.ui.stampsOpen ? 'w-64' : 'w-12'}`}
      >
        {state.ui.stampsOpen ? (
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-ink">Stamps</h2>
            <span className="pointer-events-auto">
              <IconButton
                label="Toggle stamp library"
                size="sm"
                active={state.ui.stampsOpen}
                onClick={() => dispatch({ type: 'SET_UI', patch: { stampsOpen: !state.ui.stampsOpen } })}
              >
                <IconStamp />
              </IconButton>
            </span>
          </div>
        ) : (
          <span className="pointer-events-auto flex justify-center">
            <IconButton
              label="Open stamp library"
              size="sm"
              active={state.ui.stampsOpen}
              onClick={() => dispatch({ type: 'SET_UI', patch: { stampsOpen: !state.ui.stampsOpen } })}
            >
              <IconStamp />
            </IconButton>
          </span>
        )}
        {state.ui.stampsOpen && (
          <div className="pointer-events-auto max-h-[70vh] space-y-4 overflow-y-auto scrollbar-thin pr-1">
            <section aria-label="Architecture stamps">
              <h3 className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-ink-muted">
                Architecture
              </h3>
              {grid(architecture)}
            </section>
            <section aria-label="UI wireframe stamps">
              <h3 className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-ink-muted">UI</h3>
              {grid(ui)}
            </section>
          </div>
        )}
      </aside>

      {/* Mobile: toggle button + bottom sheet */}
      <div inert={interacting} className="pointer-events-none fixed bottom-24 right-3 z-20 lg:hidden">
        <span className="pointer-events-auto">
          <IconButton
            label="Open stamp library"
            active={state.ui.stampsOpen}
            onClick={() => dispatch({ type: 'SET_UI', patch: { stampsOpen: !state.ui.stampsOpen } })}
          >
            <IconStamp />
          </IconButton>
        </span>
      </div>

      <Sheet
        open={state.ui.stampsOpen}
        onOpenChange={(open) => dispatch({ type: 'SET_UI', patch: { stampsOpen: open } })}
        title="Stamps"
      >
        <section aria-label="Architecture stamps" className="mb-4">
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">Architecture</h3>
          {grid(architecture)}
        </section>
        <section aria-label="UI wireframe stamps">
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">UI</h3>
          {grid(ui)}
        </section>
      </Sheet>
    </>
  )
}