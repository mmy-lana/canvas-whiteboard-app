import { useWhiteboard } from '../state/WhiteboardContext'
import { prevIndex, nextIndex } from '../domain/presentation/frames'
import { IconButton } from '../atoms/IconButton'
import { Divider } from '../atoms/Divider'
import { FrameThumb } from '../molecules/FrameThumb'
import { IconChevronLeft, IconChevronRight, IconClose } from '../atoms/icons'

/** Present-mode overlay: frame thumbnails, prev/next, slide counter, exit. */
export function FrameNavigator() {
  const { state, dispatch, engine } = useWhiteboard()
  const frames = state.frames

  if (!state.presenting || frames.length === 0) return null

  const index = Math.max(0, Math.min(state.presentIndex, frames.length - 1))
  const count = frames.length

  return (
    <>
      <h1 className="sr-only">Blueprint</h1>
      <nav
        aria-label="Presentation"
        className="glass-strong safe-bottom fixed inset-x-3 bottom-3 z-30 rounded-2xl px-3 py-2.5 shadow-2xl"
      >
        <div className="flex items-center gap-2">
          <IconButton label="Previous frame" size="sm" onClick={() => engine.presentTo(prevIndex(count, index))}>
            <IconChevronLeft />
          </IconButton>

          <div className="flex max-w-[55vw] items-center gap-1.5 overflow-x-auto scrollbar-thin lg:max-w-[60vw]">
            {frames.map((frame, i) => (
              <FrameThumb key={frame.id} frame={frame} index={i} active={i === index} onSelect={() => engine.presentTo(i)} />
            ))}
          </div>

          <IconButton label="Next frame" size="sm" onClick={() => engine.presentTo(nextIndex(count, index))}>
            <IconChevronRight />
          </IconButton>

          <Divider orientation="vertical" className="h-6" />

          <div className="flex flex-col items-center px-1">
            <span className="tabular-nums text-xs font-medium text-ink">
              {index + 1} / {count}
            </span>
            <span className="max-w-28 truncate text-[10px] text-ink-muted">
              {frames[index].title || 'Untitled'}
            </span>
          </div>

          <Divider orientation="vertical" className="h-6" />

          <IconButton
            label="Exit presentation"
            size="sm"
            onClick={() => dispatch({ type: 'SET_PRESENTING', presenting: false })}
          >
            <IconClose />
          </IconButton>
        </div>
      </nav>
    </>
  )
}