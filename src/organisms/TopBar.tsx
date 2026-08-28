import { useWhiteboard } from '../state/WhiteboardContext'
import { useCameraControls } from '../hooks/useCameraControls'
import { canRedo, canUndo } from '../state/selectors'
import { IconButton } from '../atoms/IconButton'
import { Tooltip } from '../atoms/Tooltip'
import { Divider } from '../atoms/Divider'
import { ThemeSwitcher } from '../molecules/ThemeSwitcher'
import { ZoomControl } from '../molecules/ZoomControl'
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
    <header inert={interacting} className="safe-top fixed inset-x-0 top-0 z-20">
      <div className="glass-panel mx-auto mt-3 flex max-w-[calc(100vw-1.5rem)] items-center gap-1 overflow-x-auto rounded-2xl px-2 py-1.5 shadow-xl scrollbar-thin lg:mt-4">
        <div className="flex shrink-0 items-center gap-2 pl-1 pr-2" aria-hidden="true">
          <span className="text-[22px] text-accent">
            <IconLogo />
          </span>
          <span className="hidden text-sm font-semibold tracking-wide text-ink sm:block">Blueprint</span>
        </div>

        <Divider orientation="vertical" className="hidden h-6 sm:block" />

        <div className="hidden shrink-0 sm:block">
          <ThemeSwitcher />
        </div>

        <Divider orientation="vertical" className="h-6" />

        <Tooltip content="Undo (Ctrl+Z)">
          <IconButton label="Undo" size="sm" disabled={!canUndo(state)} onClick={() => dispatch({ type: 'UNDO' })}>
            <IconUndo />
          </IconButton>
        </Tooltip>
        <Tooltip content="Redo (Ctrl+Y)">
          <IconButton label="Redo" size="sm" disabled={!canRedo(state)} onClick={() => dispatch({ type: 'REDO' })}>
            <IconRedo />
          </IconButton>
        </Tooltip>

        <Divider orientation="vertical" className="h-6" />

        <ZoomControl controls={controls} />

        <Divider orientation="vertical" className="hidden h-6 lg:block" />

        <div className="hidden items-center gap-0.5 lg:flex">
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

        <Tooltip content="Keyboard shortcuts (?)">
          <IconButton
            label="Keyboard shortcuts"
            size="sm"
            onClick={() => dispatch({ type: 'SET_UI', patch: { helpOpen: true } })}
          >
            <IconHelp />
          </IconButton>
        </Tooltip>

        <div className="lg:hidden">
          <MoreMenu interacting={interacting} />
        </div>
      </div>
    </header>
  )
}