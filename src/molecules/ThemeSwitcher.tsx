import { useWhiteboard } from '../state/WhiteboardContext'
import { THEME_LIST } from '../domain/themes/themes'
import { SegmentedControl } from '../atoms/SegmentedControl'

export function ThemeSwitcher() {
  const { state, dispatch } = useWhiteboard()

  return (
    <SegmentedControl
      value={state.theme}
      ariaLabel="Blueprint theme"
      size="sm"
      onChange={(theme) => dispatch({ type: 'SET_THEME', theme })}
      options={THEME_LIST.map((theme) => ({
        value: theme.id,
        label: (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border border-edge"
              style={{ backgroundColor: theme.canvasBg }}
            />
            {theme.name}
          </span>
        ),
      }))}
    />
  )
}