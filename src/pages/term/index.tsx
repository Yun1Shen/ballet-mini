import { useRef, useState } from 'react'
import Taro, { useDidShow, useRouter, useShareAppMessage } from '@tarojs/taro'
import { Button, Text, View } from '@tarojs/components'
import { CATS, UI } from '../../lib/i18n'
import { browseSection } from '../../lib/catalog-groups'
import { BY_ID, CHILDREN, PARENTS, relatedActions } from '../../lib/data'
import { playTerm } from '../../lib/audio'
import { getLang, setLang as saveLang } from '../../lib/store'
import { RealMedia } from '../../components/RealMedia'
import { MEDIA } from '../../lib/media'
import { isChineseOnly, showLiteral, termSubtitle, termTitle } from '../../lib/term-display'
import { Row } from '../../components/Row'
import type { Lang } from '../../lib/types'
import './index.css'

export default function TermPage() {
  const { params } = useRouter()
  const id = params.id ?? ''
  let decodedId = id
  try { decodedId = decodeURIComponent(id) } catch { /* unsupported route */ }
  const term = BY_ID.get(decodedId)
  const [appLang, setLang] = useState<Lang>(getLang)
  const [loading, setLoading] = useState(false)
  const playRequest = useRef(0)
  const chineseOnly = term ? isChineseOnly(term) : false
  const lang = chineseOnly ? 'zh' : appLang
  useDidShow(() => setLang(getLang()))
  useShareAppMessage(() => {
    if (!term) return { title: UI.tagline[appLang], path: '/pages/index/index' }

    const title = termTitle(term)
    const subtitle = termSubtitle(term, lang)
    return {
      title: subtitle ? `${title} · ${subtitle}` : title,
      path: `/pages/term/index?id=${encodeURIComponent(term.id)}`,
    }
  })
  if (!term) return <View className="app"><Text>{appLang === 'zh' ? '这个词条暂未开放。' : 'This entry is unavailable.'}</Text></View>

  const switchLang = (l: Lang) => { saveLang(l); setLang(l) }
  const play = async (slow: boolean) => {
    const request = ++playRequest.current
    setLoading(true)
    try {
      await playTerm(term.audioId ?? term.id, slow)
    } catch {
      if (request === playRequest.current) {
        Taro.showToast({ title: lang === 'zh' ? '发音播放失败' : 'Pronunciation failed', icon: 'none' })
      }
    } finally {
      if (request === playRequest.current) setLoading(false)
    }
  }
  const parent = PARENTS.get(term.id)
  const media = MEDIA[term.id]
  const kids = CHILDREN.get(term.id) ?? []
  const actions = relatedActions.get(term.id)
  const literal = showLiteral(term) ? `${UI.literal[lang]}${lang === 'zh' ? '：' : ': '}${term.literal[lang]}` : ''
  const nameLine = [termSubtitle(term, lang), literal].filter(Boolean).join(' · ')
  const listenKey = term.audioLang === 'fr' ? 'listen' : 'listen_' + term.audioLang

  return (
    <View className="app">
      <View className="top">
        <View className="brand"><View className="mark" /><Text className="tag">{UI.tagline[lang]}</Text></View>
        <View className="seg">
          <View className={appLang === 'zh' ? 'on' : ''} onClick={() => switchLang('zh')}>中文</View>
          <View className={appLang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>EN</View>
        </View>
      </View>
      <View className="card">
        {parent && <Text className="parent" onClick={() => Taro.navigateTo({ url: `/pages/term/index?id=${encodeURIComponent(parent.id)}` })}>{UI.partOf[lang]} {chineseOnly ? parent.name.zh : termTitle(parent)}</Text>}
        <View className="term-heading">
          <Text className={chineseOnly ? 'fr chinese-term' : 'fr'}>{termTitle(term)}</Text>
          <Button className="share-term" openType="share">{UI.shareTerm[lang]}</Button>
        </View>
        {nameLine && <Text className="name">{nameLine}</Text>}
        <View className="tags">
          <Text className={`tier t${term.tier}`}>{term.tier}</Text>
          <Text className="tagtxt">{UI['tier' + term.tier][lang]} · {browseSection(term, parent)?.label[lang] ?? CATS[term.category]?.[lang] ?? term.category}</Text>
          {term.confidence === 'low' && <Text className="badge warn">{UI.lowConf[lang]}</Text>}
        </View>
        {!chineseOnly && <View className="say">
          <View className="audio">
            <Text className="lbl">{UI[listenKey][lang]}</Text>
            <View className="chip" onClick={() => play(false)}>▶ {UI.normal[lang]}</View>
            <View className="chip" onClick={() => play(true)}>▶ {UI.slow[lang]}</View>
            {loading && <Text className="lbl">…</Text>}
          </View>
          <View className="ipa"><Text className="mono">{term.ipa}</Text><Text className="syl">{term.syllables.join(' · ')}</Text></View>
          <Text className="hint"><Text className="lbl">{UI.sayLike[lang]}</Text>{term.sayLike[lang]}</Text>
        </View>}

        {media && <RealMedia key={term.id} media={media} lang={lang} />}
        {actions && (
          <View className="block">
            <Text className="h2">{UI.relatedActions[lang]}</Text>
            <View className="list compact">{actions.map(t => <Row key={t.id} t={t} lang={lang} />)}</View>
          </View>
        )}
        {kids.length > 0 && (
          <View className="block"><Text className="h2">{UI.variants[lang]}（{kids.length}）</Text>
            <View className="list compact">{kids.map((t) => <Row key={t.id} t={t} lang={lang} />)}</View></View>
        )}

        {!actions && <View className="block"><Text className="h2">{UI.howTo[lang]}</Text><Text className="p">{term.description[lang]}</Text></View>}
        {term.keyPoints[lang].length > 0 && (
          <View className="block"><Text className="h2">{UI.keyPoints[lang]}</Text>
            {term.keyPoints[lang].map((x) => <Text key={x} className="li">• {x}</Text>)}</View>
        )}
        {!actions && term.mistakes[lang].length > 0 && (
          <View className="block"><Text className="h2">{UI.mistakes[lang]}</Text>
            {term.mistakes[lang].map((x) => <Text key={x} className="li bad">• {x}</Text>)}</View>
        )}
        <View className="block">
          <Text className="h2">{UI.sourcesLbl[lang]}</Text>
          {term.sources ? (
            <>
              {term.sources.book && <Text className="src">{UI.bookSrc[lang]} {term.sources.book}</Text>}
              {term.sources.other?.map((x) => <Text key={x} className="src">{x}</Text>)}
              {term.sources.web.map((u) => (
                <Text key={u} className="src link" onClick={() => Taro.setClipboardData({ data: u })}>{u.replace(/^https?:\/\/(www\.)?/, '')}</Text>
              ))}
            </>
          ) : <Text className="src">{UI.unchecked[lang]}</Text>}
        </View>
      </View>
      <Text className="foot">{UI.draft[appLang]}</Text>
    </View>
  )
}
