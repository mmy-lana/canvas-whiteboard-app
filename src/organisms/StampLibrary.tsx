import type { StampKind } from '../types/shapes'
import { useWhiteboard } from '../state/WhiteboardContext'
import { STAMP_CATALOG } from '../domain/stamps/stampCatalog'
import { StampCard } from '../molecules/StampCard'
import { IconButton } from '../atoms/IconButton'
import { IconStamp } from '../atoms/icons'
import { toolbarScaleClass } from '../molecules/toolbarScale'

export interface StampLibraryProps {
  interacting: boolean
}

/** Right-floating stamp panel. Click (or drag) a stamp to place it at canvas center. */
export function StampLibrary({ interacting }: StampLibraryProps) {
  const { state, dispatch, engine } = useWhiteboard()

  const place = (kind: StampKind) => {
    const vp = engine.getViewport()
    // Place at viewport center in world coords; placeStampAt auto-selects it.
    engine.placeStampAtScreen(kind, vp.width / 2, vp.height / 2)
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
    <aside
      inert={interacting}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className={`glass-panel pointer-events-auto origin-right fixed right-4 top-1/2 z-20 -translate-y-1/2 rounded-2xl shadow-xl ${toolbarScaleClass(state.ui.uiScale)} ${state.ui.stampsOpen ? 'w-64' : 'w-12'}`}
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
        <>
          <h2 className="sr-only">Stamps</h2>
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
        </>
      )}
      {state.ui.stampsOpen && (
        <div className="pointer-events-auto max-h-[75vh] space-y-4 overflow-y-auto scrollbar-thin pr-1">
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
  )
}
