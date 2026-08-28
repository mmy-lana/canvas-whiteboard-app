import type { ReactNode } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { IconClose } from './icons'
import { IconButton } from './IconButton'

export interface SheetProps {
  open: boolean
  onOpenChange(open: boolean): void
  title: string
  children: ReactNode
  className?: string
}

/** Mobile bottom sheet (slide-up, full-width, overscroll contained). */
export function Sheet({ open, onOpenChange, title, children, className }: SheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <DialogPrimitive.Content
          className={clsx(
            'glass-strong overscroll-contain fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] rounded-t-2xl p-5 pt-4 shadow-2xl scrollbar-thin safe-bottom',
            'focus-visible:outline-none',
            className,
          )}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-edge-strong" />
          <div className="flex items-center justify-between gap-4">
            <DialogPrimitive.Title className="text-balance text-base font-semibold text-ink">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <IconButton label="Close sheet" size="sm">
                <IconClose />
              </IconButton>
            </DialogPrimitive.Close>
          </div>
          <div className="mt-3 overflow-y-auto scrollbar-thin">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}