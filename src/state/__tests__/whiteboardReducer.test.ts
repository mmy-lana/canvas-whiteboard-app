import { describe, expect, it } from 'vitest'
import { INITIAL_STATE, whiteboardReducer } from '../whiteboardReducer'

describe('camera defaults', () => {
  it('starts at zoom 1 centered on the origin', () => {
    expect(INITIAL_STATE.camera).toEqual({ x: 0, y: 0, zoom: 1 })
  })

  it('RESET_VIEW returns to {x:0, y:0, zoom:1} from an arbitrary camera', () => {
    const panned = { ...INITIAL_STATE, camera: { x: 120, y: -80, zoom: 2.5 } }
    const next = whiteboardReducer(panned, { type: 'RESET_VIEW' })
    expect(next.camera).toEqual({ x: 0, y: 0, zoom: 1 })
  })
})

describe('toolbar UI state defaults', () => {
  it('defaults the UI scale to default and toolbars to expanded', () => {
    expect(INITIAL_STATE.ui.uiScale).toBe('default')
    expect(INITIAL_STATE.ui.toolDockCollapsed).toBe(false)
    expect(INITIAL_STATE.ui.propertiesCollapsed).toBe(false)
  })

  it('SET_UI patch updates the toolbar flags without touching the rest of ui', () => {
    const next = whiteboardReducer(INITIAL_STATE, {
      type: 'SET_UI',
      patch: { uiScale: 'compact', toolDockCollapsed: true },
    })
    expect(next.ui.uiScale).toBe('compact')
    expect(next.ui.toolDockCollapsed).toBe(true)
    expect(next.ui.propertiesCollapsed).toBe(false)
    expect(next.ui.stampsOpen).toBe(false)
  })
})