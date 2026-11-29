import Taro from '@tarojs/taro'
import { Text, View } from '@tarojs/components'
import { UI } from '../lib/i18n'
import { CHILDREN } from '../lib/data'
import { MEDIA } from '../lib/media'
import { isChineseOnly, termSubtitle, termTitle } from '../lib/term-display'
import type { Lang, Term } from '../lib/types'

export function Row({ t, lang, match }: { t: Term; lang: Lang; match?: Term }) {
  const kids = CHILDREN.get(t.id)?.length ?? 0
  const sub = termSubtitle(t, lang)
  const media = MEDIA[t.id]
  const matched = match && [lang === 'zh' ? termSubtitle(match, lang) : '', termTitle(match)].filter(Boolean).join(' · ')
  return (
    <View className="row" onClick={() => Taro.navigateTo({ url: `/pages/term/index?id=${encodeURIComponent(t.id)}` })}>
      <View className="row-main">
        <Text className={isChineseOnly(t) ? 'row-fr chinese-term' : 'row-fr'}>{termTitle(t)}</Text>
        {sub && <Text className="row-sub">{sub}</Text>}
        {matched && <Text className="row-match">{lang === 'zh' ? '匹配到' : 'Matched'} {matched}</Text>}
      </View>
      <View className="row-meta">
        <Text className="badge">{media?.video ? (lang === 'zh' ? '真人视频' : 'Video') : media?.photos ? (lang === 'zh' ? '实拍照片' : 'Photo') : UI.textEntry[lang]}</Text>
        {kids > 0 && <Text className="badge">{kids} {UI.more[lang]}</Text>}
      </View>
    </View>
  )
}
