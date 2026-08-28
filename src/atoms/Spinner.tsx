import clsx from 'clsx'

export interface SpinnerProps {
  size?: number
  label?: string
  className?: string
}

/** Reduced-motion-safe spinner (static under prefers-reduced-motion). */
export function Spinner({ size = 18, label = 'Working…', className }: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role="status"
      aria-label={label}
      className={clsx('shrink-0 motion-safe:animate-spin', className)}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" fill="none" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </svg>
  )
}