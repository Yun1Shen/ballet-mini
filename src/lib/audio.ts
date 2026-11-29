import Taro from '@tarojs/taro'

let stopCurrent: (() => void) | undefined

export async function playTerm(id: string, slow: boolean): Promise<void> {
  stopCurrent?.()
  const ctx = Taro.createInnerAudioContext()
  return new Promise((resolve, reject) => {
    const cancel = () => finish()
    const finish = (error?: unknown) => {
      if (stopCurrent !== cancel) return
      stopCurrent = undefined
      clearTimeout(startTimeout)
      ctx.destroy()
      if (error) reject(error)
      else resolve()
    }
    const startTimeout = setTimeout(() => finish(new Error('Pronunciation did not start')), 8000)

    stopCurrent = cancel
    try {
      ctx.onPlay(() => clearTimeout(startTimeout))
      ctx.onEnded(cancel)
      ctx.onError(finish)
      ctx.src = `/pages/term/audio/${id}${slow ? '_slow' : ''}.m4a`
      ctx.play()
    } catch (error) {
      finish(error)
    }
  })
}
