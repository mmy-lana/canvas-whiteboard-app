import { describe, expect, it } from 'vitest'
import { exportToSvg } from '../exportSvg'
import { exportViewBox } from '../exportBounds'
import { createRectFrom, createEllipse, createLine, createText, createArrow, createDiamond, createStamp } from '../../shapes/shapeFactories'

const STYLE = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid' as const, opacity: 1 }

describe('exportViewBox', () => {
  it('frames content with padding', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const vb = exportViewBox([rect], 48)
    expect(vb.x).toBe(-48)
    expect(vb.y).toBe(-48)
    expect(vb.w).toBe(196)
    expect(vb.h).toBe(146)
  })

  it('handles an empty document', () => {
    const vb = exportViewBox([])
    expect(vb.w).toBeGreaterThanOrEqual(32 + 96)
  })
})

describe('exportToSvg', () => {
  it('wraps output in an svg with a viewBox', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const svg = exportToSvg([rect])
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg).toContain('viewBox=')
    expect(svg).toContain('</svg>')
  })

  it('maps a rect to an SVG rect element', () => {
    const rect = createRectFrom(10, 20, 100, 50, STYLE)
    const svg = exportToSvg([rect])
    expect(svg).toContain('<rect x="10" y="20" width="100" height="50"')
  })

  it('maps an ellipse to an SVG ellipse element', () => {
    const ellipse = createEllipse({ x: 0, y: 0 }, { x: 80, y: 40 }, STYLE)
    const svg = exportToSvg([ellipse])
    expect(svg).toContain('<ellipse cx="40" cy="20" rx="40" ry="20"')
  })

  it('maps a diamond to a polygon', () => {
    const diamond = createDiamond({ x: 0, y: 0 }, { x: 100, y: 60 }, STYLE)
    const svg = exportToSvg([diamond])
    expect(svg).toContain('<polygon points=')
  })

  it('maps a line to an SVG line element', () => {
    const line = createLine({ x: 0, y: 0 }, { x: 120, y: 40 }, STYLE)
    const svg = exportToSvg([line])
    expect(svg).toContain('<line x1="0" y1="0" x2="120" y2="40"')
  })

  it('emits an arrow body plus an arrowhead polygon', () => {
    const arrow = createArrow({ x: 0, y: 0 }, { x: 100, y: 0 }, STYLE)
    const svg = exportToSvg([arrow])
    expect(svg).toContain('<line')
    expect(svg).toContain('<polygon')
  })

  it('escapes text content', () => {
    const text = createText(0, 0, 'A <B> & "C"', STYLE, 16)
    const svg = exportToSvg([text])
    expect(svg).toContain('&lt;B&gt;')
    expect(svg).toContain('&amp;')
  })

  it('emits a stamp fragment', () => {
    const stamp = createStamp('database', 0, 0, STYLE)
    const svg = exportToSvg([stamp])
    expect(svg).toContain('<path')
  })

  it('renders dashed strokes with stroke-dasharray', () => {
    const rect = createRectFrom(0, 0, 10, 10, { ...STYLE, dash: 'dashed' })
    const svg = exportToSvg([rect])
    expect(svg).toContain('stroke-dasharray="10 8"')
  })

  it('includes the theme background rect', () => {
    const rect = createRectFrom(0, 0, 10, 10, STYLE)
    const svg = exportToSvg([rect], { themeId: 'navy' })
    expect(svg).toContain('fill="#0B192C"')
  })

  it('honors opacity', () => {
    const rect = createRectFrom(0, 0, 10, 10, { ...STYLE, opacity: 0.5 })
    const svg = exportToSvg([rect])
    expect(svg).toContain('opacity="0.5"')
  })
})