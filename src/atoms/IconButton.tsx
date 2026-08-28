import type { ButtonHTMLAttributes, ReactNode } from 'react'
import clsx from 'clsx'

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name for the icon-only button (required). */
  label: string
  active?: boolean
  size?: 'sm' | 'md'
  children: ReactNode
}

export function IconButton({
  label,
  active = false,
  size = 'md',
  className,
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-lg text-[18px] transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-40',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        size === 'sm' ? 'h-8 w-8' : 'h-9 w-9',
        active ? 'bg-accent/20 text-accent' : 'text-ink-muted hover:bg-hover hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}