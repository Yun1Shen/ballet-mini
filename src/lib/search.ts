import type { Term } from './types'

// Lower-case, strip accents and punctuation: "Pas de bourrée" -> "pas de bourree"
export const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9一-鿿]+/g, ' ').trim()

// Rough French sound key so "pa de bure" finds "pas de bourrée" and "arabesk" finds "arabesque".
const sound = (s: string) =>
  norm(s)
    .replace(/eau|au/g, 'o').replace(/ou/g, 'u').replace(/qu|que\b|c(?=[aou])|k/g, 'k').replace(/ph/g, 'f')
    .replace(/(e|er|ez|es|et|s|t|x|d)\b/g, '').replace(/([a-z])\1+/g, '$1').replace(/h/g, '').replace(/\s+/g, '')

const grams = (s: string) => { const g = new Set<string>(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g }
const dice = (a: string, b: string) => {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0
  const A = grams(a), B = grams(b); let n = 0
  A.forEach((x) => { if (B.has(x)) n++ })
  return (2 * n) / (A.size + B.size)
}

interface Indexed { t: Term; fr: string; id: string; snd: string; other: string; names: string[] }
export function buildIndex(terms: Term[]): Indexed[] {
  return terms.map((t) => ({
    t, fr: norm(t.fr), id: norm(t.id), snd: sound(t.fr),
    other: ' ' + norm([t.name.zh, t.name.en, t.literal.zh, t.literal.en, t.id].join(' ')),
    names: t.name.zh.split(/[\/、，,（）()]/).map(norm).filter(Boolean),
  }))
}

export function search(index: Indexed[], q: string): Term[] {
  const nq = norm(q)
  if (!nq) return []
  const sq = sound(q)
  const scored: [number, Indexed][] = []
  for (const x of index) {
    let s = 0
    if (x.fr === nq) s = 100
    else if (x.id === nq) s = 98
    else if (x.fr.startsWith(nq)) s = 80 - x.fr.length / 10
    else if (x.fr.includes(nq)) s = 60 - x.fr.length / 10
    else if (x.names.includes(nq)) s = 95
    else if (x.other.includes(' ' + nq)) s = 57
    else if (x.other.includes(nq)) s = 52
    else {
      const d = Math.max(dice(sq, x.snd), dice(nq.replace(/ /g, ''), x.fr.replace(/ /g, '')))
      if (d >= 0.5) s = d * 50 - x.fr.length / 20
    }
    if (s > 0) { if (x.t.level === 'main') s += 2; scored.push([s, x]) }
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, 60).map(([, x]) => x.t)
}
