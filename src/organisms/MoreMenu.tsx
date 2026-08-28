import * as PopoverPrimitive from '@radix-ui/react-popover'
import { useWhiteboard } from '../state/WhiteboardContext'
import { IconButton } from '../atoms/IconButton'
import { ThemeSwitcher } from '../molecules/ThemeSwitcher'
import { ToolbarScaleControl } from '../molecules/ToolbarScaleControl'
import { IconExport, IconHelp, IconMore, IconOpen, IconPresent } from '../atoms/icons'

export interface MoreMenuProps {
  interacting: boolean
}

/** Mobile-only secondary actions popover (theme, present, export, save, help). */
export function MoreMenu({ interacting }: MoreMenuProps) {
  const { state, dispatch } = useWhiteboard()

  const itemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'

  return (
    <PopoverPrimitive.Root
      open={state.ui.moreOpen}
      onOpenChange={(open) => dispatch({ type: 'SET_UI', patch: { moreOpen: open } })}
    >
      <PopoverPrimitive.Trigger asChild>
        <IconButton label="More actions" size="sm" active={state.ui.moreOpen}>
          <IconMore />
        </IconButton>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          inert={interacting}
          align="end"
          sideOffset={8}
          className="glass-strong z-50 w-56 rounded-xl p-2 shadow-2xl"
        >
          <div className="mb-2 px-2 pt-1">
            <ThemeSwitcher />
          </div>
          <div className="mb-2 px-2">
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-ink-muted">Toolbar size</p>
            <ToolbarScaleControl />
          </div>
          <div className="mb-1.5 flex flex-col gap-0.5">
            <button
              type="button"
              className={itemClass}
              disabled={state.frames.length === 0}
              onClick={() => {
                dispatch({ type: 'SET_PRESENTING', presenting: true })
                dispatch({ type: 'SET_UI', patch: { moreOpen: false } })
              }}
            >
              <IconPresent />
              Present
            </button>
            <button
              type="button"
              className={itemClass}
              disabled={state.shapes.length === 0}
              onClick={() => {
                dispatch({ type: 'SET_UI', patch: { exportOpen: true, moreOpen: false } })
              }}
            >
              <IconExport />
              Export
            </button>
            <button
              type="button"
              className={itemClass}
              onClick={() => {
                dispatch({ type: 'SET_UI', patch: { saveLoadOpen: true, moreOpen: false } })
              }}
            >
              <IconOpen />
              Save / Load
            </button>
            <button
              type="button"
              className={itemClass}
              onClick={() => {
                dispatch({ type: 'SET_UI', patch: { helpOpen: true, moreOpen: false } })
              }}
            >
              <IconHelp />
              Shortcuts
            </button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}