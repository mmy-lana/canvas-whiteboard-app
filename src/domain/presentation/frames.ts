import type { Camera, Frame, Viewport } from '../../types/document'
import { id } from '../../lib/id'
import { cameraForBounds } from '../../lib/transform'

export function createFrame(title: string, x: number, y: number, w: number, h: number): Frame {
  return { id: id('frame'), title, x, y, w, h }
}

export const FRAME_MIN_WIDTH = 320
export const FRAME_MIN_HEIGHT = 240
export const FRAME_PADDING = 48

/** Camera that centers + fits a frame inside the viewport. */
export function frameCamera(frame: Frame, viewport: Viewport): Camera {
  return cameraForBounds({ x: frame.x, y: frame.y, w: frame.w, h: frame.h }, viewport, FRAME_PADDING)
}

export function nextIndex(count: number, current: number): number {
  if (count <= 1) return current
  return (current + 1) % count
}

export function prevIndex(count: number, current: number): number {
  if (count <= 1) return current
  return (current - 1 + count) % count
}