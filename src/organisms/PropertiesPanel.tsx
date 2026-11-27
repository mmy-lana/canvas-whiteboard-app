import { useWhiteboard } from '../state/WhiteboardContext'
import { selectedShapes } from '../state/selectors'
import { Button } from '../atoms/Button'
import { Sheet } from '../atoms/Sheet'
import { PropertyBar } from '../molecules/PropertyBar'
import { IconButton } from '../atoms/IconButton'
import { IconBrush, IconChevronDown, IconChevronUp } from '../atoms/icons'
import { toolbarScaleClass } from '../molecules/toolbarScale'

const STYLE_TOOLS: ReadonlySet<string> = new Set([
  'brush',
  'line',
  'rect',
  'ellipse',
  'diamond',
  'arrow',
  'text',
  'dimension',
  'stamp',
])

export interface PropertiesPanelProps {
  interacting: boolean
}

/** Desktop floating property bar; mobile opens a bottom Sheet via "Tune". */
export function PropertiesPanel({ interacting }: PropertiesPanelProps) {
  const { state, dispatch } = useWhiteboard()
  const selection = selectedShapes(state)
  const showBar = selection.length > 0 || STYLE_TOOLS.has(state.tool)

  return (
    <>
      <h2 className="sr-only">Properties</h2>
      {showBar && (
        <div
          inert={interacting}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className={`glass-panel pointer-events-auto origin-top fixed left-1/2 top-16 z-10 hidden w-max max-w-[calc(100vw-3rem)] -translate-x-1/2 rounded-2xl shadow-xl md:block lg:top-20 ${toolbarScaleClass(state.ui.uiScale)}`}
        >
          {state.ui.propertiesCollapsed ? (
            <div className="pointer-events-auto flex items-center gap-2">
              <IconButton
                label="Expand properties"
                size="sm"
                onClick={() => dispatch({ type: 'SET_UI', patch: { propertiesCollapsed: false } })}
              >
                <IconChevronDown />
              </IconButton>
              <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">Tune</span>
            </div>
          ) : (
            <div className="pointer-events-auto flex items-center gap-1">
              <PropertyBar />
              <IconButton
                label="Minimize properties"
                size="sm"
                onClick={() => dispatch({ type: 'SET_UI', patch: { propertiesCollapsed: true } })}
              >
                <IconChevronUp />
              </IconButton>
            </div>
          )}
        </div>
      )}

      <div inert={interacting} className="pointer-events-none fixed bottom-24 left-3 z-20 md:hidden">
        <Button
          variant="secondary"
          size="sm"
          className="pointer-events-auto"
          onClick={() => dispatch({ type: 'SET_UI', patch: { propertiesOpen: true } })}
        >
          <IconBrush />
          Tune
        </Button>
      </div>

      <Sheet
        open={state.ui.propertiesOpen}
        onOpenChange={(open) => dispatch({ type: 'SET_UI', patch: { propertiesOpen: open } })}
        title="Shape Properties"
      >
        <PropertyBar />
      </Sheet>
    </>
  )
}