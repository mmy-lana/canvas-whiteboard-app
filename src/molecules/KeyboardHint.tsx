import type { ReactNode } from 'react'

export interface KeyboardHintProps {
  children: ReactNode
}

/** Styled <kbd> chip for shortcut hints. */
export function KeyboardHint({ children }: KeyboardHintProps) {
  return (
    <kbd className="rounded border border-edge bg-hover px-1 py-0.5 font-mono text-[10px] leading-none text-ink-muted">
      {children}
    </kbd>
  )
}