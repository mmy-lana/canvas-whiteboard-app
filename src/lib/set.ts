/** Immutable set helpers returning new Set instances. */

export function addToSet<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set)
  next.add(value)
  return next
}

export function removeFromSet<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set)
  next.delete(value)
  return next
}

export function toggleInSet<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

export function unionSets<T>(...sets: ReadonlySet<T>[]): Set<T> {
  const out = new Set<T>()
  for (const set of sets) for (const v of set) out.add(v)
  return out
}

export function intersectSets<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): Set<T> {
  const out = new Set<T>()
  for (const v of a) if (b.has(v)) out.add(v)
  return out
}

/** Toggle membership of `value` in an id list (selection toggle helper). */
export function toggleInArray<T>(list: readonly T[], value: T): T[] {
  if (list.includes(value)) return list.filter((v) => v !== value)
  return [...list, value]
}