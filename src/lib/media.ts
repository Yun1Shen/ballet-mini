import Taro from '@tarojs/taro'
import catalog from '../data/public-catalog.json'
import type { T } from './types'

interface Clip { file: string; poster: string; title?: T; note: T }
export interface Media {
  video?: Clip & { alternatives?: Clip[] }
  photos?: { images: { file: string; label: T }[]; note?: T }
}

declare const __LEXIQUE_MEDIA_ORIGIN__: string
declare const __LEXIQUE_CLOUDBASE_ENV__: string
const origin = __LEXIQUE_MEDIA_ORIGIN__.replace(/\/+$/, '')
let cloudInitialized = false

export async function resolveMediaUrls(paths: string[]): Promise<ReadonlyMap<string, string>> {
  if (!__LEXIQUE_CLOUDBASE_ENV__) {
    return new Map(paths.map(path => [path, `${origin}/${path}`]))
  }
  if (!cloudInitialized) {
    Taro.cloud.init({ env: __LEXIQUE_CLOUDBASE_ENV__ })
    cloudInitialized = true
  }
  const response = await Taro.cloud.callFunction({ name: 'lexiqueMediaUrls', data: { paths } })
  const result = response.result as { urls?: Record<string, string> } | undefined
  const urls = new Map<string, string>()
  for (const path of paths) {
    const url = result?.urls?.[path]
    if (typeof url === 'string' && url.startsWith('https://')) urls.set(path, url)
  }
  return urls
}

export const MEDIA: Partial<Record<string, Media>> = catalog.media
