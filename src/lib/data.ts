import type { Term } from './types'
import { buildIndex } from './search'
import catalog from '../data/public-catalog.json'

export const TERMS = catalog.terms as Term[]
export const BY_ID = new Map(TERMS.map((t) => [t.id, t]))
export const CHILDREN = new Map<string, Term[]>()
for (const t of TERMS) if (t.parent) CHILDREN.set(t.parent, [...(CHILDREN.get(t.parent) ?? []), t])
export const INDEX = buildIndex(TERMS)
