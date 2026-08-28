import type { Camera, GridConfig, Viewport } from '../../types/document'
import type { Vec2 } from '../../types/common'
import { dot } from '../../lib/math'
import type { Theme } from '../themes/themeTypes'

export interface GridCacheInput {
  theme: Theme
  grid: GridConfig
  camera: Camera
  viewport: Viewport
}

export function gridCacheKey(input: GridCacheInput): string {
  const { theme, grid, camera, viewport } = input
  return `${theme.id}|${grid.type}|${grid.size}|${camera.zoom}|${viewport.width}x${viewport.height}@${viewport.dpr}`
}

function isMajorIndex(k: number, every: number): boolean {
  if (every <= 1) return true
  return ((k % every) + every) % every === 0
}

/** Intersect the infinite line `d * n + t * dir` with the viewport rect. */
function segmentThroughRect(
  n: Vec2,
  d: number,
  dir: Vec2,
  width: number,
  height: number,
): [Vec2, Vec2] | null {
  const ts: number[] = []
  const push = (t: number) => {
    if (Number.isFinite(t)) ts.push(t)
  }
  if (Math.abs(dir.x) > 1e-9) {
    push((0 - d * n.x) / dir.x)
    push((width - d * n.x) / dir.x)
  }
  if (Math.abs(dir.y) > 1e-9) {
    push((0 - d * n.y) / dir.y)
    push((height - d * n.y) / dir.y)
  }
  if (ts.length < 2) return null
  let tMin = Infinity
  let tMax = -Infinity
  for (const t of ts) {
    const px = d * n.x + t * dir.x
    const py = d * n.y + t * dir.y
    if (px >= -0.5 && px <= width + 0.5 && py >= -0.5 && py <= height + 0.5) {
      if (t < tMin) tMin = t
      if (t > tMax) tMax = t
    }
  }
  if (tMax < tMin) return null
  const p0: Vec2 = { x: d * n.x + tMin * dir.x, y: d * n.y + tMin * dir.y }
  const p1: Vec2 = { x: d * n.x + tMax * dir.x, y: d * n.y + tMax * dir.y }
  return [p0, p1]
}

/** Render the grid to an offscreen canvas cached by (theme, type, zoom, size). */
export function renderGridCache(input: GridCacheInput): HTMLCanvasElement {
  const { theme, grid, camera, viewport } = input
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(viewport.width * viewport.dpr))
  canvas.height = Math.max(1, Math.round(viewport.height * viewport.dpr))
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0)

  const size = Math.max(4, grid.size)
  const spacing = size * camera.zoom
  if (spacing < 3) return canvas

  const width = viewport.width
  const height = viewport.height
  const startWorldX = camera.x
  const startWorldY = camera.y
  const endWorldX = camera.x + width / camera.zoom
  const endWorldY = camera.y + height / camera.zoom
  const firstCol = Math.floor(startWorldX / size)
  const lastCol = Math.ceil(endWorldX / size)
  const firstRow = Math.floor(startWorldY / size)
  const lastRow = Math.ceil(endWorldY / size)

  if (grid.type === 'dot') {
    const dotSize = Math.max(1, Math.min(2.5, spacing * 0.18))
    const majorDotSize = dotSize * 1.6
    for (let k = firstCol; k <= lastCol; k += 1) {
      const sx = (k * size - camera.x) * camera.zoom
      for (let m = firstRow; m <= lastRow; m += 1) {
        const sy = (m * size - camera.y) * camera.zoom
        const major = isMajorIndex(k, theme.gridMajorEvery) && isMajorIndex(m, theme.gridMajorEvery)
        ctx.fillStyle = major ? theme.gridMajorColor : theme.gridColor
        const d = major ? majorDotSize : dotSize
        ctx.fillRect(sx - d / 2, sy - d / 2, d, d)
      }
    }
    return canvas
  }

  ctx.lineWidth = 1
  for (let k = firstCol; k <= lastCol; k += 1) {
    const sx = (k * size - camera.x) * camera.zoom
    ctx.strokeStyle = isMajorIndex(k, theme.gridMajorEvery) ? theme.gridMajorColor : theme.gridColor
    ctx.beginPath()
    ctx.moveTo(sx, 0)
    ctx.lineTo(sx, height)
    ctx.stroke()
  }
  for (let m = firstRow; m <= lastRow; m += 1) {
    const sy = (m * size - camera.y) * camera.zoom
    ctx.strokeStyle = isMajorIndex(m, theme.gridMajorEvery) ? theme.gridMajorColor : theme.gridColor
    ctx.beginPath()
    ctx.moveTo(0, sy)
    ctx.lineTo(width, sy)
    ctx.stroke()
  }

  if (grid.type === 'isometric') {
    const dirA: Vec2 = { x: Math.cos(Math.PI / 6), y: Math.sin(Math.PI / 6) }
    const dirB: Vec2 = { x: Math.cos(-Math.PI / 6), y: Math.sin(-Math.PI / 6) }
    const nA: Vec2 = { x: -dirA.y, y: dirA.x }
    const nB: Vec2 = { x: -dirB.y, y: dirB.x }
    const drawFamily = (dir: Vec2, n: Vec2) => {
      const corners: Vec2[] = [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: width, y: height },
        { x: 0, y: height },
      ]
      let dMin = Infinity
      let dMax = -Infinity
      for (const c of corners) {
        const d = dot(c, n)
        if (d < dMin) dMin = d
        if (d > dMax) dMax = d
      }
      const kMin = Math.floor(dMin / spacing)
      const kMax = Math.ceil(dMax / spacing)
      ctx.strokeStyle = theme.gridColor
      for (let k = kMin; k <= kMax; k += 1) {
        const seg = segmentThroughRect(n, k * spacing, dir, width, height)
        if (!seg) continue
        ctx.beginPath()
        ctx.moveTo(seg[0].x, seg[0].y)
        ctx.lineTo(seg[1].x, seg[1].y)
        ctx.stroke()
      }
    }
    drawFamily(dirA, nA)
    drawFamily(dirB, nB)
  }

  return canvas
}