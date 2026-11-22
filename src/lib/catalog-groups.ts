// Public browsing relationships. The source dictionary's parents and IDs remain intact.
const ALIASES: Record<string, string> = {
  'battement-developpe': 'developpe',
  'battement-fondu': 'fondu-e',
  'battement-frappe': 'frappe',
  tendu: 'battement-tendu',
  'cou-de-pied': 'sur-le-cou-de-pied',
  'positions-of-the-arms': 'position-des-bras',
  'cinq-positions-des-pieds': 'positions-of-the-feet',
  'five-positions': 'positions-of-the-feet',
}

const VARIANTS: Record<string, string[]> = {
  'positions-of-the-feet': [
    'en-premiere', 'en-seconde', 'en-troisieme', 'en-quatrieme', 'en-cinquieme', 'en-sixieme',
  ],
  'sur-le-cou-de-pied': ['sur-le-cou-de-pied-avant', 'sur-le-cou-de-pied-derriere'],
  frappe: ['battement-frappe-double'],
}

type Entry = { id: string; parent: string | null }

export function groupCatalog<T extends Entry>(terms: T[]) {
  const byId = new Map(terms.map(t => [t.id, t]))
  const parents = new Map<string, T>()
  const children = new Map<string, T[]>()
  const addVariant = (id: string, parentId: string) => {
    const child = byId.get(id)
    const parent = byId.get(ALIASES[parentId] ?? parentId)
    if (!child || !parent || child === parent || parents.has(id)) return
    parents.set(id, parent)
    children.set(parent.id, [...(children.get(parent.id) ?? []), child])
  }

  for (const [alias, id] of Object.entries(ALIASES)) {
    const parent = byId.get(id)
    if (byId.has(alias) && parent) parents.set(alias, parent)
  }
  for (const [parent, ids] of Object.entries(VARIANTS)) {
    for (const id of ids) addVariant(id, parent)
  }
  for (const term of terms) {
    if (term.parent) addVariant(term.id, term.parent)
  }

  const roots = terms.filter(t => !parents.has(t.id))
  const groupResults = (matches: T[]) => {
    const results = new Map<string, { term: T; match?: T }>()
    for (const match of matches) {
      const term = parents.get(match.id) ?? match
      if (!results.has(term.id)) results.set(term.id, { term, match: term.id === match.id ? undefined : match })
    }
    return [...results.values()]
  }
  return { byId, parents, children, roots, groupResults }
}
