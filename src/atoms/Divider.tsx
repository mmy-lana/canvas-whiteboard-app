import * as SeparatorPrimitive from '@radix-ui/react-separator'
import clsx from 'clsx'

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  className?: string
}

export function Divider({ orientation = 'horizontal', className }: DividerProps) {
  return (
    <SeparatorPrimitive.Root
      orientation={orientation}
      decorative
      className={clsx(
        'shrink-0 bg-edge',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className,
      )}
    />
  )
}