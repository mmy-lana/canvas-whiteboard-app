import { useEffect } from 'react'
import type { RefObject } from 'react'

/** Observe an element's size and fire `onResize` whenever it changes. */
export function useResizeObserver(ref: RefObject<HTMLElement | null>, onResize: () => void): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => onResize())
    observer.observe(el)
    onResize()
    return () => observer.disconnect()
  }, [ref, onResize])
}