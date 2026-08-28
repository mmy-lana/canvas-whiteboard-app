import type { ReactNode } from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import clsx from 'clsx'

export interface ToggleProps {
  checked: boolean
  onCheckedChange(checked: boolean): void
  label: ReactNode
  description?: ReactNode
}

/** Radix switch styled as a compact blueprint toggle. */
export function Toggle({ checked, onCheckedChange, label, description }: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm text-ink">{label}</div>
        {description && <div className="text-xs text-ink-muted">{description}</div>}
      </div>
      <SwitchPrimitive.Root
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={clsx(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors duration-150',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          checked ? 'bg-accent' : 'bg-hover border border-edge',
        )}
      >
        <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-panel-solid shadow transition-transform duration-150 data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-slate-950" />
      </SwitchPrimitive.Root>
    </div>
  )
}