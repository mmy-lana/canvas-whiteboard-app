import type { StampKind } from '../../types/shapes'

export type StampCategory = 'architecture' | 'ui'

export interface StampDef {
  kind: StampKind
  name: string
  category: StampCategory
  defaultWidth: number
  defaultHeight: number
}

export const STAMP_CATALOG: StampDef[] = [
  { kind: 'database', name: 'Database', category: 'architecture', defaultWidth: 120, defaultHeight: 96 },
  { kind: 'server', name: 'Server', category: 'architecture', defaultWidth: 112, defaultHeight: 96 },
  { kind: 'cloud', name: 'Cloud', category: 'architecture', defaultWidth: 128, defaultHeight: 88 },
  { kind: 'gateway', name: 'Gateway', category: 'architecture', defaultWidth: 120, defaultHeight: 96 },
  { kind: 'client', name: 'Client', category: 'architecture', defaultWidth: 128, defaultHeight: 96 },
  { kind: 'button', name: 'Button', category: 'ui', defaultWidth: 96, defaultHeight: 40 },
  { kind: 'input', name: 'Input Field', category: 'ui', defaultWidth: 128, defaultHeight: 44 },
  { kind: 'card', name: 'Card', category: 'ui', defaultWidth: 128, defaultHeight: 88 },
  { kind: 'modal', name: 'Modal', category: 'ui', defaultWidth: 140, defaultHeight: 96 },
]

const DEFAULT_SIZES: Record<StampKind, { w: number; h: number }> = Object.fromEntries(
  STAMP_CATALOG.map((def) => [def.kind, { w: def.defaultWidth, h: def.defaultHeight }]),
) as Record<StampKind, { w: number; h: number }>

export function stampDef(kind: StampKind): StampDef {
  return STAMP_CATALOG.find((def) => def.kind === kind) ?? STAMP_CATALOG[0]
}

export function stampDefaultSize(kind: StampKind): { w: number; h: number } {
  return DEFAULT_SIZES[kind]
}

export const STAMP_KINDS: StampKind[] = STAMP_CATALOG.map((def) => def.kind)