import Taro from '@tarojs/taro'

// WeChat's own API; Taro doesn't type it. Downloads a subpackage on demand.
declare const wx: { loadSubpackage?: (o: { name: string; success: () => void; fail: (e: unknown) => void }) => void } | undefined
import { PACK_OF } from './packs'

// Audio lives in subpackages (one per letter group) so the main package stays small.
// Load the pack on first use, then play from its local path.
const loaded = new Set<string>()
let current: Taro.InnerAudioContext | null = null

export function packFor(id: string): string {
  return PACK_OF[id[0]] ?? PACK_OF['_']
}

export async function playTerm(id: string, slow: boolean): Promise<void> {
  const pack = packFor(id)
  if (!loaded.has(pack)) {
    if (typeof wx !== 'undefined' && wx?.loadSubpackage) {
      await new Promise<void>((resolve, reject) => wx!.loadSubpackage!({ name: pack, success: resolve, fail: reject }))
    }
    loaded.add(pack)
  }
  current?.stop()
  current?.destroy()
  const ctx = Taro.createInnerAudioContext()
  ctx.src = `/${pack}/audio/${id}${slow ? '_slow' : ''}.m4a`
  ctx.play()
  current = ctx
}
