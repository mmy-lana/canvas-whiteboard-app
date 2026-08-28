import { useWhiteboard } from '../state/WhiteboardContext'
import { selectedShapes } from '../state/selectors'
import { Button } from '../atoms/Button'
import { Sheet } from '../atoms/Sheet'
import { PropertyBar } from '../molecules/PropertyBar'
import { IconBrush } from '../atoms/icons'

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
      {showBar && (
        <div
          inert={interacting}
          className="glass-panel pointer-events-none fixed left-1/2 top-16 z-10 hidden w-max max-w-[calc(100vw-3rem)] -translate-x-1/2 rounded-2xl px-4 py-3 shadow-xl md:block lg:top-20"
        >
          <div className="pointer-events-auto">
            <PropertyBar />
          </div>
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