let counter = 0

function randomId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  counter += 1
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`
}

/** Collision-free id generator with a counter fallback for older runtimes. */
export function id(prefix = 'shape'): string {
  return randomId(prefix)
}