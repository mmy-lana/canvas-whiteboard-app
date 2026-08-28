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
  const lines = text.split('\n')
  if (!ctx) {
    const maxLen = Math.max(...lines.map((l) => l.length), 1)
    return { width: maxLen * fontSize * 0.58, height: lines.length * fontSize * 1.25 }
  }
  ctx.save()
  ctx.font = textFont(fontSize)
  let maxWidth = 0
  for (const line of lines) {
    const w = ctx.measureText(line || ' ').width
    if (w > maxWidth) maxWidth = w
  }
  ctx.restore()
  return { width: maxWidth, height: Math.max(1, lines.length) * fontSize * 1.25 }
}

/** Wrap text to `maxWidth` (world units) at the given font size, preserving explicit newlines. */
export function wrapLines(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  maxWidth: number,
  fontSize: number,
): string[] {
  const paragraphs = text.split('\n')
  const outLines: string[] = []

  for (const paragraph of paragraphs) {
    if (paragraph === '') {
      outLines.push('')
      continue
    }
    const words = paragraph.split(/(\s+)/)
    let current = ''
    for (const word of words) {
      const candidate = current + word
      const width = ctx ? measureText(ctx, candidate, fontSize).width : estimateTextWidth(candidate, fontSize)
      if (width > maxWidth && current.trim() !== '') {
        outLines.push(current.trimEnd())
        current = word.trimStart()
      } else {
        current = candidate
      }
    }
    if (current !== '') outLines.push(current.trimEnd())
  }

  return outLines.length > 0 ? outLines : ['']
}

export function lineHeight(fontSize: number): number {
  return fontSize * 1.25
}