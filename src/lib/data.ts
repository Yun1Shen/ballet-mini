import type { Term } from './types'
import { buildIndex } from './search'
import catalog from '../data/public-catalog.json'
import { groupCatalog } from './catalog-groups'

export const TERMS = catalog.terms as Term[]
export const { byId: BY_ID, parents: PARENTS, children: CHILDREN, roots: ROOTS, searchable, relatedActions, groupResults } = groupCatalog(TERMS)
export const INDEX = buildIndex(searchable)
