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

export const COMBINATION_ACTION_IDS: Record<string, string[]> = {
  'tombe-pas-de-bourree': ['tombe-e', 'pas-de-bourree'],
  'tombe-coupe-assemble': ['tombe-e', 'coupe', 'assemble'],
  'sissonne-tombe-assemble': ['sissonne', 'tombe-e', 'assemble'],
  'glissade-assemble': ['glissade', 'assemble'],
  'glissade-jete': ['glissade', 'jete'],
}

export const COMBINATION_SUPPORT_IDS = new Set(['coupe', 'sissonne'])

const TURN_TERMS = ['chaines', 'pirouette', 'soutenu', 'fouette', 'emboite-en-tournant', 'grand-fouette']
const JUMP_TERMS = [
  'saute', 'echappe', 'changement-de-pied', 'assemble', 'jete', 'glissade', 'temps-leve', 'ballonne',
  'ballotte', 'emboite', 'brise', 'sissonne-fermee', 'sissonne-ouverte', 'sissonne-fondu', 'saut-de-basque',
  'pas-de-chat', 'grand-jete', 'entrechat-quatre', 'royale', 'entrechat-cinq', 'entrechat-trois',
]
const EXECUTION_TERMS = ['a-terre', 'en-l-air', 'en-tournant', 'tour-lent', 'battu']

export const FEATURED_TERM_IDS = new Set([...TURN_TERMS, ...JUMP_TERMS, ...EXECUTION_TERMS])

// This order controls both the category filters and the grouped list.
const BROWSE_SECTIONS = [
  { id: 'basics', label: { zh: '基础动作', en: 'Basic movements' }, categories: ['barre', 'adagio', 'pointe'], terms: [
    'plie', 'battement-tendu', 'battement-tendu-jete', 'rond-de-jambe-a-terre', 'grand-rond-de-jambe-jete',
    'fondu-e', 'frappe', 'flic-flac', 'petit-battement-sur-le-cou-de-pied', 'adagio', 'developpe',
    'enveloppe', 'penche-e', 'grand-battement-jete', 'releve',
  ] },
  { id: 'turns', label: { zh: '转', en: 'Turns' }, categories: ['turn'], terms: TURN_TERMS },
  { id: 'jumps', label: { zh: '跳', en: 'Jumps' }, categories: ['jump', 'beat'], terms: JUMP_TERMS },
  { id: 'steps', label: { zh: '舞步与连接', en: 'Steps and transitions' }, categories: ['linking', 'travel'], terms: [
    'balance', 'pas-de-basque', 'pas-de-bourree', 'pique', 'tombe-e', 'coupe', 'port-de-bras', 'temps-lie', 'chasse',
  ] },
  { id: 'execution', label: { zh: '动作的完成方式', en: 'Ways to perform a movement' }, categories: [], terms: EXECUTION_TERMS },
  { id: 'combinations', label: { zh: '组合动作', en: 'Combinations' }, categories: [], terms: Object.keys(COMBINATION_ACTION_IDS) },
  { id: 'positions', label: { zh: '位置与舞姿', en: 'Positions and poses' }, categories: ['position', 'arms', 'pose'], terms: [
    'positions-of-the-feet', 'position-des-bras', 'arabesque', 'attitude', 'ecarte', 'sur-le-cou-de-pied', 'retire',
  ] },
  { id: 'directions', label: { zh: '方向与方位', en: 'Directions and orientations' }, categories: ['direction'], terms: [
    'a-la-seconde', 'devant', 'derriere', 'de-face', 'epaulement', 'croise', 'efface', 'en-dehors', 'en-dedans',
  ] },
]

type BrowseTerm = { id: string; category: string }

export function browseSection(term: BrowseTerm, parent?: BrowseTerm) {
  return BROWSE_SECTIONS.find(section => section.terms.includes(term.id))
    ?? BROWSE_SECTIONS.find(section => section.terms.includes(parent?.id ?? ''))
    ?? BROWSE_SECTIONS.find(section => section.categories.includes((parent ?? term).category))
}

export function groupBySection<T extends BrowseTerm>(rows: { term: T; match?: T }[], orderTerms: boolean) {
  const groups = new Map<string, typeof rows>()
  for (const row of rows) {
    const key = browseSection(row.term)?.id ?? row.term.category
    const group = groups.get(key)
    if (group) group.push(row)
    else groups.set(key, [row])
  }
  const keys = new Set([...BROWSE_SECTIONS.map(section => section.id), ...groups.keys()])
  return [...keys].flatMap(key => {
    const items = groups.get(key)
    if (!items) return []
    const section = BROWSE_SECTIONS.find(section => section.id === key)
    if (orderTerms && section) {
      const order = new Map(section.terms.map((id, index) => [id, index]))
      items.sort((a, b) => (order.get(a.term.id) ?? section.terms.length) - (order.get(b.term.id) ?? section.terms.length))
    }
    return [{ key, label: section?.label, items }]
  })
}

type Entry = { id: string; fr: string; parent: string | null }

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

  const searchable = terms.filter(t => !COMBINATION_SUPPORT_IDS.has(t.id))
  const listedTerm = (term: T) => FEATURED_TERM_IDS.has(term.id) ? term : parents.get(term.id) ?? term
  const roots = searchable.filter(t => listedTerm(t) === t)
  const relatedActions = new Map(Object.entries(COMBINATION_ACTION_IDS).map(([id, actions]) => [id,
    actions.flatMap(action => {
      const term = byId.get(action)
      return term ? [term] : []
    }),
  ]))
  const groupResults = (matches: T[]) => {
    const results = new Map<string, { term: T; match?: T }>()
    for (const match of matches) {
      const term = listedTerm(match)
      if (!results.has(term.id)) results.set(term.id, { term, match: term.fr === match.fr ? undefined : match })
    }
    return [...results.values()]
  }
  return { byId, parents, children, roots, searchable, relatedActions, groupResults }
}
