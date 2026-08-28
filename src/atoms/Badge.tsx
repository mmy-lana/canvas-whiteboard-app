import type { ReactNode } from 'react'
import clsx from 'clsx'

export interface BadgeProps {
  children: ReactNode
  tone?: 'default' | 'accent' | 'danger'
  className?: string
}

export function Badge({ children, tone = 'default', className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
        tone === 'default' && 'bg-hover text-ink-muted',
        tone === 'accent' && 'bg-accent/15 text-accent',
        tone === 'danger' && 'bg-red-500/15 text-red-400',
        className,
      )}
    >
      {children}
    </span>
  )
}