import type { StampShape } from '../../types/shapes'
import type { Theme } from '../themes/themeTypes'

function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function roundRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2)
  return (
    `M${x + rr},${y} ` +
    `L${x + w - rr},${y} ` +
    `Q${x + w},${y} ${x + w},${y + rr} ` +
    `L${x + w},${y + h - rr} ` +
    `Q${x + w},${y + h} ${x + w - rr},${y + h} ` +
    `L${x + rr},${y + h} ` +
    `Q${x},${y + h} ${x},${y + h - rr} ` +
    `L${x},${y + rr} ` +
    `Q${x},${y} ${x + rr},${y} ` +
    'Z'
  )
}

function num(v: number): string {
  return v.toFixed(1)
}

function fill(stroke: string): string {
  return ` fill="none" stroke="${esc(stroke)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`
}

function databaseSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  const topY = y + h * 0.18
  const bottomY = y + h * 0.82
  return (
    `<path d="M${num(x)},${num(topY)} V${num(bottomY)} C${num(x)},${num(bottomY + h * 0.12)} ${num(x + w)},${num(bottomY + h * 0.12)} ${num(x + w)},${num(bottomY)} V${num(topY)} C${num(x + w)},${num(topY - h * 0.12)} ${num(x)},${num(topY - h * 0.12)} ${num(x)},${num(topY)} Z"${fill(shape.style.stroke)}/>` +
    `<ellipse cx="${num(x + w / 2)}" cy="${num(topY)}" rx="${num(w / 2)}" ry="${num(h * 0.12)}"${fill(shape.style.stroke)}/>` +
    `<ellipse cx="${num(x + w / 2)}" cy="${num(bottomY)}" rx="${num(w / 2)}" ry="${num(h * 0.12)}"${fill(shape.style.stroke)}/>`
  )
}

function serverSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  const rows = 3
  const gap = h * 0.12
  const rowH = (h - gap * (rows + 1)) / rows
  let out = ''
  for (let i = 0; i < rows; i += 1) {
    const ry = y + gap + i * (rowH + gap)
    out +=
      `<path d="${roundRectPath(x, ry, w, rowH, 3)}"${fill(shape.style.stroke)}/>` +
      `<line x1="${num(x + w * 0.08)}" y1="${num(ry + rowH / 2)}" x2="${num(x + w * 0.24)}" y2="${num(ry + rowH / 2)}"${fill(shape.style.stroke)}/>` +
      `<circle cx="${num(x + w * 0.86)}" cy="${num(ry + rowH / 2)}" r="2.5" fill="${esc(shape.style.stroke)}"/>`
  }
  return out
}

function cloudSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  const cx = x + w / 2
  const cy = y + h * 0.56
  return (
    `<path d="M${num(cx - w * 0.2)},${num(cy)} ` +
    `A${num(h * 0.16)},${num(h * 0.16)} 0 1 1 ${num(cx - w * 0.04)},${num(cy - h * 0.2)} ` +
    `A${num(h * 0.2)},${num(h * 0.2)} 0 1 1 ${num(cx + w * 0.16)},${num(cy - h * 0.12)} ` +
    `A${num(h * 0.18)},${num(h * 0.18)} 0 1 1 ${num(cx + w * 0.24)},${num(cy)} ` +
    `A${num(h * 0.15)},${num(h * 0.15)} 0 1 1 ${num(cx - w * 0.2)},${num(cy)} Z"${fill(shape.style.stroke)}/>`
  )
}

function gatewaySvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  const bodyH = h * 0.34
  const by = y + h * 0.3
  return (
    `<path d="${roundRectPath(x, by, w, bodyH, 4)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + w * 0.12)}" y1="${num(by + bodyH / 2)}" x2="${num(x + w * 0.3)}" y2="${num(by + bodyH / 2)}"${fill(shape.style.stroke)}/>` +
    `<circle cx="${num(x + w * 0.16)}" cy="${num(by + bodyH / 2)}" r="3" fill="${esc(shape.style.stroke)}"/>` +
    `<line x1="${num(x + w * 0.7)}" y1="${num(by)}" x2="${num(x + w * 0.7)}" y2="${num(y + h * 0.08)}"${fill(shape.style.stroke)}/>` +
    `<path d="M${num(x + w * 0.7 - h * 0.14)},${num(y + h * 0.08)} A${num(h * 0.14)},${num(h * 0.14)} 0 0 1 ${num(x + w * 0.7 + h * 0.14)},${num(y + h * 0.08)}"${fill(shape.style.stroke)}/>` +
    `<path d="M${num(x + w * 0.7 - h * 0.26)},${num(y + h * 0.08)} A${num(h * 0.26)},${num(h * 0.26)} 0 0 1 ${num(x + w * 0.7 + h * 0.26)},${num(y + h * 0.08)}"${fill(shape.style.stroke)}/>`
  )
}

function clientSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  const screenW = w * 0.82
  const screenH = h * 0.66
  const sx = x + (w - screenW) / 2
  const sy = y + h * 0.08
  return (
    `<path d="${roundRectPath(sx, sy, screenW, screenH, 4)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + w * 0.32)}" y1="${num(y + h * 0.78)}" x2="${num(x + w * 0.68)}" y2="${num(y + h * 0.78)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + w / 2)}" y1="${num(y + h * 0.78)}" x2="${num(x + w / 2)}" y2="${num(y + h * 0.9)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + w * 0.2)}" y1="${num(y + h * 0.9)}" x2="${num(x + w * 0.8)}" y2="${num(y + h * 0.9)}"${fill(shape.style.stroke)}/>`
  )
}

function buttonSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  const fs = Math.max(10, Math.round(h * 0.4))
  return (
    `<path d="${roundRectPath(x, y, w, h, Math.min(10, h / 2))}"${fill(shape.style.stroke)}/>` +
    `<text x="${num(x + w / 2)}" y="${num(y + h / 2)}" font-size="${fs}" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif" fill="${esc(shape.style.stroke)}" text-anchor="middle" dominant-baseline="central">Button</text>`
  )
}

function inputSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  const fs = Math.max(9, Math.round(h * 0.34))
  return (
    `<path d="${roundRectPath(x, y, w, h, 5)}"${fill(shape.style.stroke)}/>` +
    `<text x="${num(x + 10)}" y="${num(y + h / 2)}" font-size="${fs}" font-family="ui-sans-serif, system-ui, sans-serif" fill="${esc(shape.style.stroke)}" opacity="0.55" dominant-baseline="central">Type…</text>`
  )
}

function cardSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  return (
    `<path d="${roundRectPath(x, y, w, h, 5)}"${fill(shape.style.stroke)}/>` +
    `<path d="${roundRectPath(x + 8, y + 8, w - 16, h * 0.4, 3)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + 10)}" y1="${num(y + h * 0.6)}" x2="${num(x + w - 10)}" y2="${num(y + h * 0.6)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + 10)}" y1="${num(y + h * 0.74)}" x2="${num(x + w * 0.6)}" y2="${num(y + h * 0.74)}"${fill(shape.style.stroke)}/>`
  )
}

function modalSvg(shape: StampShape): string {
  const { x, y, w, h } = shape
  return (
    `<path d="${roundRectPath(x, y, w, h, 6)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x)}" y1="${num(y + h * 0.2)}" x2="${num(x + w)}" y2="${num(y + h * 0.2)}"${fill(shape.style.stroke)}/>` +
    `<circle cx="${num(x + 12)}" cy="${num(y + h * 0.1)}" r="2"${fill(shape.style.stroke)}/>` +
    `<circle cx="${num(x + 20)}" cy="${num(y + h * 0.1)}" r="2"${fill(shape.style.stroke)}/>` +
    `<circle cx="${num(x + 28)}" cy="${num(y + h * 0.1)}" r="2"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + 12)}" y1="${num(y + h * 0.38)}" x2="${num(x + w - 12)}" y2="${num(y + h * 0.38)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + 12)}" y1="${num(y + h * 0.55)}" x2="${num(x + w * 0.7)}" y2="${num(y + h * 0.55)}"${fill(shape.style.stroke)}/>` +
    `<line x1="${num(x + 12)}" y1="${num(y + h * 0.72)}" x2="${num(x + w * 0.5)}" y2="${num(y + h * 0.72)}"${fill(shape.style.stroke)}/>`
  )
}

/** SVG fragment for a stamp, in its local coordinate space (0..w, 0..h). */
export function stampToSvg(shape: StampShape, _theme: Theme): string {
  switch (shape.kind) {
    case 'database':
      return databaseSvg(shape)
    case 'server':
      return serverSvg(shape)
    case 'cloud':
      return cloudSvg(shape)
    case 'gateway':
      return gatewaySvg(shape)
    case 'client':
      return clientSvg(shape)
    case 'button':
      return buttonSvg(shape)
    case 'input':
      return inputSvg(shape)
    case 'card':
      return cardSvg(shape)
    case 'modal':
      return modalSvg(shape)
  }
}