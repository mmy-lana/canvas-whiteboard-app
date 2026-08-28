import type { ReactNode } from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'

export interface TooltipProps {
  content: ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  children: ReactNode
}

/** A11y-correct tooltip (Radix), hand-skinned with the glass surface token. */
export function Tooltip({ content, side = 'bottom', sideOffset = 8, children }: TooltipProps) {
  return (
    <TooltipPrimitive.Root delayDuration={300}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={sideOffset}
          className="glass-strong z-50 max-w-56 rounded-lg px-2.5 py-1.5 text-xs text-ink shadow-xl"
        >
          {content}
          <TooltipPrimitive.Arrow className="fill-panel-solid" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}