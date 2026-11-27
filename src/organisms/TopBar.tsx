import { useWhiteboard } from '../state/WhiteboardContext'
import { useCameraControls } from '../hooks/useCameraControls'
import { canRedo, canUndo } from '../state/selectors'
import { IconButton } from '../atoms/IconButton'
import { Tooltip } from '../atoms/Tooltip'
import { Divider } from '../atoms/Divider'
import { ThemeSwitcher } from '../molecules/ThemeSwitcher'
import { ZoomControl } from '../molecules/ZoomControl'
import { ToolbarScaleControl } from '../molecules/ToolbarScaleControl'
import { toolbarScaleClass } from '../molecules/toolbarScale'
import { MoreMenu } from './MoreMenu'
import {
  IconExport,
  IconHelp,
  IconLogo,
  IconOpen,
  IconPresent,
  IconRedo,
  IconUndo,
} from '../atoms/icons'

export interface TopBarProps {
  interacting: boolean
}

/** Responsive floating top pill: theme, undo/redo, zoom, present, export, save. */
export function TopBar({ interacting }: TopBarProps) {
  const { state, dispatch, engine } = useWhiteboard()
  const controls = useCameraControls(engine)

  return (
    <header inert={interacting} className="safe-top pointer-events-none fixed inset-x-0 top-0 z-20">
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className={`glass-panel pointer-events-auto origin-top mx-auto mt-3 flex max-w-[calc(100vw-1.5rem)] items-center overflow-x-auto rounded-2xl shadow-xl scrollbar-thin lg:mt-4 ${toolbarScaleClass(state.ui.uiScale)}`}
      >
        <h1 className="flex shrink-0 items-center gap-2 pl-1 pr-2">
          <span className="text-[22px] text-accent">
            <IconLogo />
          </span>
          <span className="sr-only text-sm font-semibold tracking-wide text-ink sm:not-sr-only sm:block">
            Blueprint
          </span>
        </h1>

        <Divider orientation="vertical" className="hidden h-6 sm:block" />

        <div className="pointer-events-auto hidden shrink-0 sm:block">
          <ThemeSwitcher />
        </div>

        <Divider orientation="vertical" className="hidden h-6 lg:block" />

        <div className="pointer-events-auto hidden lg:block">
          <ToolbarScaleControl />
        </div>

        <Divider orientation="vertical" className="h-6" />

        <span className="pointer-events-auto">
          <Tooltip content="Undo (Ctrl+Z)">
            <IconButton label="Undo" size="sm" disabled={!canUndo(state)} onClick={() => dispatch({ type: 'UNDO' })}>
              <IconUndo />
            </IconButton>
          </Tooltip>
        </span>
        <span className="pointer-events-auto">
          <Tooltip content="Redo (Ctrl+Y)">
            <IconButton label="Redo" size="sm" disabled={!canRedo(state)} onClick={() => dispatch({ type: 'REDO' })}>
              <IconRedo />
            </IconButton>
          </Tooltip>
        </span>

        <Divider orientation="vertical" className="h-6" />

        <div className="pointer-events-auto">
          <ZoomControl controls={controls} />
        </div>

        <Divider orientation="vertical" className="hidden h-6 lg:block" />

        <div className="pointer-events-auto hidden items-center gap-0.5 lg:flex">
          <Tooltip content="Present frames">
            <IconButton
              label="Present frames"
              size="sm"
              disabled={state.frames.length === 0}
              onClick={() => dispatch({ type: 'SET_PRESENTING', presenting: true })}
            >
              <IconPresent />
            </IconButton>
          </Tooltip>
          <Tooltip content="Export">
            <IconButton
              label="Export"
              size="sm"
              disabled={state.shapes.length === 0}
              onClick={() => dispatch({ type: 'SET_UI', patch: { exportOpen: true } })}
            >
              <IconExport />
            </IconButton>
          </Tooltip>
          <Tooltip content="Save / load .blueprint">
            <IconButton
              label="Save or load .blueprint"
              size="sm"
              onClick={() => dispatch({ type: 'SET_UI', patch: { saveLoadOpen: true } })}
            >
              <IconOpen />
            </IconButton>
          </Tooltip>
        </div>

        <span className="pointer-events-auto">
          <Tooltip content="Keyboard shortcuts (?)">
            <IconButton
              label="Keyboard shortcuts"
              size="sm"
              onClick={() => dispatch({ type: 'SET_UI', patch: { helpOpen: true } })}
            >
              <IconHelp />
            </IconButton>
          </Tooltip>
        </span>

        <div className="pointer-events-auto lg:hidden">
          <MoreMenu interacting={interacting} />
        </div>
      </div>
    </header>
  )
}