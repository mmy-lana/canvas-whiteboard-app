import { useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import clsx from 'clsx'

export interface SegmentedOption<T extends string | number> {
  value: T
  label: ReactNode
  title?: string
  disabled?: boolean
}

export interface SegmentedControlProps<T extends string | number> {
  value: T
  options: SegmentedOption<T>[]
  onChange(value: T): void
  ariaLabel: string
  size?: 'sm' | 'md'
  disabled?: boolean
  className?: string
}

/** Keyboard-accessible segmented control (roving tabindex + arrow keys). */
export function SegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
  disabled = false,
  className,
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)

  const focusIndex = (index: number) => {
    const container = containerRef.current
    if (!container) return
    const buttons = container.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    const target = buttons[index]
    if (target) {
      target.focus()
      const option = options[index]
      if (option && !option.disabled) onChange(option.value)
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const enabled = options.map((o, i) => ({ o, i })).filter(({ o }) => !o.disabled)
    const currentEnabledIndex = enabled.findIndex(({ o }) => o.value === value)
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      next = enabled[(currentEnabledIndex + 1) % enabled.length]?.i ?? currentEnabledIndex
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      next = enabled[(currentEnabledIndex - 1 + enabled.length) % enabled.length]?.i ?? currentEnabledIndex
    }
    if (next !== null) {
      e.preventDefault()
      focusIndex(next)
    }
  }

  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => e.stopPropagation()}
      className={clsx(
        'pointer-events-auto inline-flex items-center gap-0.5 rounded-lg border border-edge bg-hover p-0.5',
        size === 'sm' ? 'h-8' : 'h-9',
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            title={option.title ?? option.label?.toString()}
            disabled={disabled || option.disabled}
            onClick={() => onChange(option.value)}
            onPointerDown={(e) => e.stopPropagation()}
            tabIndex={selected ? 0 : -1}
            className={clsx(
              'inline-flex cursor-pointer items-center justify-center rounded-md px-2.5 text-xs font-medium transition-colors duration-150',
              size === 'sm' ? 'h-6.5' : 'h-7',
              'disabled:cursor-not-allowed disabled:opacity-40',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
              selected ? 'bg-panel-solid text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
              'active:bg-hover active:scale-[0.98]',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}