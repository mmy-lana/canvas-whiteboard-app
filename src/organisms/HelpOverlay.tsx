import { useWhiteboard } from '../state/WhiteboardContext'
import { Modal } from '../atoms/Modal'
import { KeyboardHint } from '../molecules/KeyboardHint'
import { Divider } from '../atoms/Divider'

interface Shortcut {
  keys: string[]
  action: string
}

const SHORTCUTS: Shortcut[] = [
  { keys: ['V', 'B', 'L', 'R', 'O', 'D', 'A', 'T', 'M', 'N', 'H'], action: 'Switch tools' },
  { keys: ['Space', 'Drag'], action: 'Pan the canvas' },
  { keys: ['Scroll'], action: 'Zoom at cursor' },
  { keys: ['Ctrl', 'Z'], action: 'Undo' },
  { keys: ['Ctrl', 'Shift', 'Z'], action: 'Redo' },
  { keys: ['Ctrl', 'D'], action: 'Duplicate selection' },
  { keys: ['Del', 'Backspace'], action: 'Delete selection' },
  { keys: ['Ctrl', 'A'], action: 'Select all' },
  { keys: ['Ctrl', 'C'], action: 'Copy selection' },
  { keys: ['Ctrl', 'V'], action: 'Paste' },
  { keys: ['?'], action: 'Toggle this help' },
  { keys: ['G'], action: 'Toggle grid' },
  { keys: ['F'], action: 'Fit to content' },
  { keys: ['0'], action: 'Reset zoom' },
  { keys: ['Esc'], action: 'Deselect / close dialogs' },
]

/** Keyboard shortcut cheat sheet (toggled with `?`). */
export function HelpOverlay() {
  const { state, dispatch } = useWhiteboard()

  return (
    <Modal
      open={state.ui.helpOpen}
      onOpenChange={(next) => dispatch({ type: 'SET_UI', patch: { helpOpen: next } })}
      title="Keyboard Shortcuts"
      description="Every gesture has a keyboard alternative."
    >
      <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1 scrollbar-thin">
        {SHORTCUTS.map((shortcut) => (
          <li key={shortcut.action} className="flex items-center justify-between gap-4">
            <span className="text-sm text-ink">{shortcut.action}</span>
            <span className="flex flex-wrap items-center justify-end gap-1">
              {shortcut.keys.map((key) => (
                <KeyboardHint key={key}>{key}</KeyboardHint>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <Divider className="my-4" />
      <p className="text-xs text-ink-muted">
        Double-click a text shape to edit it. Drag stamps from the library onto the canvas. Draw a wobbly
        circle or box with the brush and it will snap to a clean shape.
      </p>
    </Modal>
  )
}