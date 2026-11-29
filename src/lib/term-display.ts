import type { Lang, Term } from './types'

const chineseOnlyIds = new Set([
  'en-premiere', 'en-seconde', 'en-troisieme', 'en-quatrieme', 'en-cinquieme', 'en-sixieme',
])
const literalIds = new Set(['battement-tendu', 'tendu', 'battement-tendu-jete', 'jete', 'fondu-e', 'battement-fondu'])

export function isChineseOnly(term: Term) {
  return chineseOnlyIds.has(term.id) || term.parent === 'position-des-bras'
}

export function termTitle(term: Term) {
  return isChineseOnly(term) ? term.name.zh : term.fr
}

export function termSubtitle(term: Term, lang: Lang) {
  if (isChineseOnly(term)) return ''
  return lang === 'zh' || term.name.en !== term.fr ? term.name[lang] : ''
}

export function showLiteral(term: Term) {
  return literalIds.has(term.id)
}
