import type { ToolId } from '../types/document'
import { useWhiteboard } from '../state/WhiteboardContext'
import { ToolbarGroup } from '../molecules/ToolbarGroup'
import { IconButton } from '../atoms/IconButton'
import { IconChevronLeft, IconChevronRight } from '../atoms/icons'
import { toolbarScaleClass } from '../molecules/toolbarScale'

export interface ToolDockProps {
  interacting: boolean
}

const GROUPS: { label: string; tools: ToolId[] }[] = [
  { label: 'Select', tools: ['select', 'pan'] },
  { label: 'Draw', tools: ['brush', 'line', 'rect', 'ellipse', 'diamond', 'arrow'] },
  { label: 'Annotate', tools: ['text', 'dimension', 'lasso'] },
]

/** Responsive tool dock: vertical rail ≥lg, horizontal bottom dock below. */
export function ToolDock({ interacting }: ToolDockProps) {
  const { state, dispatch } = useWhiteboard()
  const onSelect = (tool: ToolId) => dispatch({ type: 'SET_TOOL', tool })

  return (
    <>
      <h2 className="sr-only">Tools</h2>
      <div
        inert={interacting}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className={`glass-panel pointer-events-auto origin-left fixed left-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center rounded-2xl shadow-xl lg:flex ${toolbarScaleClass(state.ui.uiScale)} ${state.ui.toolDockCollapsed ? 'w-12' : 'w-auto'}`}
      >
        <span className="pointer-events-auto">
          {state.ui.toolDockCollapsed ? (
            <IconButton
              label="Expand tool dock"
              size="sm"
              onClick={() => dispatch({ type: 'SET_UI', patch: { toolDockCollapsed: false } })}
            >
              <IconChevronRight />
            </IconButton>
          ) : (
            <IconButton
              label="Collapse tool dock"
              size="sm"
              onClick={() => dispatch({ type: 'SET_UI', patch: { toolDockCollapsed: true } })}
            >
              <IconChevronLeft />
            </IconButton>
          )}
        </span>
        {!state.ui.toolDockCollapsed &&
          GROUPS.map((group) => (
            <div key={group.label} className="pointer-events-auto">
              <ToolbarGroup
                label={group.label}
                tools={group.tools}
                activeTool={state.tool}
                onSelect={onSelect}
              />
            </div>
          ))}
      </div>

      <div
        inert={interacting}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="glass-panel pointer-events-auto safe-bottom fixed inset-x-3 bottom-3 z-20 rounded-2xl p-2 shadow-xl lg:hidden"
      >
        <div className="flex items-center justify-around gap-1 overflow-x-auto scrollbar-thin">
          {GROUPS.map((group) => (
            <div key={group.label} className="pointer-events-auto">
              <ToolbarGroup
                label={group.label}
                tools={group.tools}
                activeTool={state.tool}
                onSelect={onSelect}
                orientation="horizontal"
              />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}