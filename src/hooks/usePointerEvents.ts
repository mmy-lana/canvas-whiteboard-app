import type { PointerEvent as ReactPointerEvent } from 'react'
import type { PointerEvt } from '../types/tools'
import type { Vec2 } from '../types/common'

export type PointerKind = PointerEvt['kind']

/** Canvas-relative pointer position in CSS pixels. */
export function offsetInCanvas(e: { clientX: number; clientY: number; currentTarget: EventTarget | null }): Vec2 {
  const rect = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect()
  if (!rect) return { x: 0, y: 0 }
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

/** Normalize a React pointer event into the engine's PointerEvt shape. */
export function toPointerEvt(e: ReactPointerEvent, kind: PointerKind, pt?: Vec2): PointerEvt {
  const p = pt ?? offsetInCanvas(e)
  return {
    id: e.pointerId,
    kind,
    x: p.x,
    y: p.y,
    button: e.button,
    buttons: e.buttons,
    shift: e.shiftKey,
    alt: e.altKey,
    ctrl: e.ctrlKey,
    meta: e.metaKey,
  }
}

/** True when the event target is a text-editable control (hotkeys should not fire). */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}