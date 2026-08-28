export function textFont(fontSize: number): string {
  return `600 ${fontSize}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
}

export function estimateTextWidth(text: string, fontSize: number): number {
  return text.length * fontSize * 0.58
}

export function measureText(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  fontSize: number,
): { width: number; height: number } {
  if (!ctx) return { width: estimateTextWidth(text, fontSize), height: fontSize * 1.25 }
  ctx.save()
  ctx.font = textFont(fontSize)
  const metrics = ctx.measureText(text)
  ctx.restore()
  return { width: metrics.width, height: fontSize * 1.25 }
}

/** Wrap text to `maxWidth` (world units) at the given font size. */
export function wrapLines(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  maxWidth: number,
  fontSize: number,
): string[] {
  const words = text.split(/(\s+)/)
  if (words.length === 0) return []
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current + word
    const width = ctx ? measureText(ctx, candidate, fontSize).width : estimateTextWidth(candidate, fontSize)
    if (width > maxWidth && current !== '') {
      lines.push(current.trim())
      current = word.trimStart()
    } else {
      current = candidate
    }
  }
  if (current.trim() !== '') lines.push(current.trim())
  return lines.length > 0 ? lines : [text]
}

export function lineHeight(fontSize: number): number {
  return fontSize * 1.25
}