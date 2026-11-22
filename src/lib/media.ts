import catalog from '../data/public-catalog.json'
import type { T } from './types'

interface Clip { file: string; poster: string; title?: T; note: T }
export interface Media {
  video?: Clip & { alternatives?: Clip[] }
  photos?: { images: { file: string; label: T }[]; note?: T }
}

declare const __LEXIQUE_MEDIA_ORIGIN__: string
const origin = __LEXIQUE_MEDIA_ORIGIN__.replace(/\/+$/, '')
export const mediaUrl = (path: string) => origin + '/' + path
export const MEDIA: Record<string, Media> = catalog.media
