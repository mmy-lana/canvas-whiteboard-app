const numberFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** Distance label in world pixels, e.g. `240 px`. */
export function formatDistance(px: number): string {
  return `${numberFormatter.format(Math.round(px))} px`
}

/** Zoom percentage label, e.g. `125%`. */
export function formatZoom(zoom: number): string {
  return `${numberFormatter.format(Math.round(zoom * 100))}%`
}

/** Plain integer count with locale digits. */
export function formatCount(count: number): string {
  return numberFormatter.format(count)
}

/** Sanitize a document title into a safe file stem. */
export function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_ ]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
  return cleaned || 'blueprint'
}

export function timestampFilename(stem: string, ext: string): string {
  const stamp = new Date().toISOString().slice(0, 10)
  return `${stem}-${stamp}.${ext}`
}