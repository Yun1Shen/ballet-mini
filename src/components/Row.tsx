import Taro from '@tarojs/taro'
import { Text, View } from '@tarojs/components'
import { UI } from '../lib/i18n'
import { CHILDREN } from '../lib/data'
import { MEDIA } from '../lib/media'
import type { Lang, Term } from '../lib/types'

export function Row({ t, lang, match }: { t: Term; lang: Lang; match?: Term }) {
  const kids = CHILDREN.get(t.id)?.length ?? 0
  const sub = lang === 'zh' ? t.name.zh : (t.name.en !== t.fr ? t.name.en : t.literal.en)
  return (
    <View className="row" onClick={() => Taro.navigateTo({ url: `/pages/term/index?id=${encodeURIComponent(t.id)}` })}>
      <View className="row-main">
        <Text className="row-fr">{t.fr}</Text><Text className="row-sub">{sub}</Text>
        {match && <Text className="row-match">{lang === 'zh' ? '匹配到 ' + match.name.zh + ' · ' + match.fr : 'Matched ' + match.fr}</Text>}
      </View>
      <View className="row-meta">
        <Text className="badge">{MEDIA[t.id]?.video ? (lang === 'zh' ? '真人视频' : 'Video') : (lang === 'zh' ? '实拍照片' : 'Photo')}</Text>
        {kids > 0 && <Text className="badge">{kids} {UI.more[lang]}</Text>}
        <Text className={`tier t${t.tier}`}>{t.tier}</Text>
      </View>
    </View>
  )
}
