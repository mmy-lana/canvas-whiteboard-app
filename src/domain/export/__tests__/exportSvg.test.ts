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

describe('exportToSvg text escaping (user-entered text)', () => {
  it('escapes a <script> payload in a text element', () => {
    const text = createText(0, 0, "<script>alert('xss')</script>", STYLE, 16)
    const svg = exportToSvg([text])
    expect(svg).not.toContain('<script')
    expect(svg).toContain('&lt;script&gt;')
  })

  it('does not let user text break out of its <text> node', () => {
    const payload = '</text><script>alert(1)</script>'
    const text = createText(0, 0, payload, STYLE, 16)
    const svg = exportToSvg([text])
    // The payload's closing tag is escaped; only the serializer's own </text> is raw.
    expect(svg).toContain('&lt;/text&gt;')
    expect(svg.split('</text>').length - 1).toBe(1)

    // Parsing proves no element injection: no <script>, and the text round-trips as data.
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
    expect(doc.querySelector('parsererror')).toBeNull()
    expect(doc.querySelector('script')).toBeNull()
    expect(doc.querySelector('text')?.textContent).toBe(payload)
  })

  it('escapes markup characters in multi-line text tspans', () => {
    const text = createText(0, 0, '<b>bold</b>\n& "quoted"', STYLE, 16)
    const svg = exportToSvg([text])
    expect(svg).not.toContain('<b>')
    expect(svg).toContain('&lt;b&gt;bold&lt;/b&gt;')
    expect(svg).toContain('&amp; &quot;quoted&quot;')
  })

  it('escapes a breakout attempt in the document title', () => {
    const text = createText(0, 0, 'ok', STYLE, 16)
    const svg = exportToSvg([text], { title: '</title><script>alert(1)</script>' })
    expect(svg).not.toContain('<script')
    expect(svg).toContain('&lt;/title&gt;')
  })
})