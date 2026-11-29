export type Lang = 'zh' | 'en'
export type T = Record<Lang, string>
export type TL = Record<Lang, string[]>
export type School = 'rad' | 'vaganova'

export interface Term {
  id: string
  fr: string
  level: 'main' | 'sub'
  parent: string | null
  name: T
  literal: T
  ipa: string
  syllables: string[]
  sayLike: T
  category: string
  tier: 'A' | 'B' | 'C'
  description: T
  keyPoints: TL
  mistakes: TL
  schools: Record<School, T | null>
  countsNote?: T
  confidence: 'high' | 'medium' | 'low'
  note: string
  bookPage: number
  sources?: { book: string; web: string[]; other?: string[] }
  audioLang: 'fr' | 'en' | 'it'
  audioId?: string
}
