import { useState } from 'react'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { Text, View } from '@tarojs/components'
import { CATS, UI } from '../../lib/i18n'
import { BY_ID, CHILDREN } from '../../lib/data'
import { playTerm } from '../../lib/audio'
import { getLang, getSchool, setLang as saveLang, setSchool as saveSchool } from '../../lib/store'
import { RealMedia } from '../../components/RealMedia'
import { MEDIA } from '../../lib/media'
import { Row } from '../../components/Row'
import type { Lang, School } from '../../lib/types'
import './index.css'

export default function TermPage() {
  const { params } = useRouter()
  const id = params.id ?? ''
  let decodedId = id
  try { decodedId = decodeURIComponent(id) } catch { /* unsupported route */ }
  const term = BY_ID.get(decodedId)
  const [lang, setLang] = useState<Lang>(getLang)
  const [school, setSchool] = useState<School>(getSchool)
  const [loading, setLoading] = useState(false)
  useDidShow(() => { setLang(getLang()); setSchool(getSchool()) })
  if (!term) return <View className="app"><Text>{lang === 'zh' ? '这个词条暂未开放。' : 'This entry is unavailable.'}</Text></View>

  const switchLang = (l: Lang) => { saveLang(l); setLang(l) }
  const switchSchool = (s: School) => { saveSchool(s); setSchool(s) }
  const play = async (slow: boolean) => {
    setLoading(true)
    try { await playTerm(term.id, slow) } catch { Taro.showToast({ title: lang === 'zh' ? '音频加载失败' : 'Audio failed', icon: 'none' }) }
    setLoading(false)
  }
  const parent = term.parent ? BY_ID.get(term.parent) : undefined
  const kids = CHILDREN.get(term.id) ?? []
  const note = term.schools[school]
  const nameLine = lang === 'zh'
    ? `${term.name.zh} · ${UI.literal.zh}：${term.literal.zh}`
    : `${term.name.en !== term.fr ? term.name.en + ' · ' : ''}${UI.literal.en}: ${term.literal.en}`
  const listenKey = term.audioLang === 'fr' ? 'listen' : 'listen_' + term.audioLang

  return (
    <View className="app">
      <View className="top">
        <View className="brand"><Text className="mark">Lexique</Text></View>
        <View className="seg">
          <View className={lang === 'zh' ? 'on' : ''} onClick={() => switchLang('zh')}>中文</View>
          <View className={lang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>EN</View>
        </View>
      </View>
      <View className="card">
        {parent && <Text className="parent" onClick={() => Taro.navigateTo({ url: `/pages/term/index?id=${encodeURIComponent(parent.id)}` })}>{UI.partOf[lang]} {parent.fr}</Text>}
        <Text className="fr">{term.fr}</Text>
        <Text className="name">{nameLine}</Text>
        <View className="tags">
          <Text className={`tier t${term.tier}`}>{term.tier}</Text>
          <Text className="tagtxt">{UI['tier' + term.tier][lang]} · {CATS[term.category]?.[lang] ?? term.category}</Text>
          {term.confidence === 'low' && <Text className="badge warn">{UI.lowConf[lang]}</Text>}
        </View>
        <View className="say">
          <View className="audio">
            <Text className="lbl">{UI[listenKey][lang]}</Text>
            <View className="chip" onClick={() => play(false)}>▶ {UI.normal[lang]}</View>
            <View className="chip" onClick={() => play(true)}>▶ {UI.slow[lang]}</View>
            {loading && <Text className="lbl">…</Text>}
          </View>
          <View className="ipa"><Text className="mono">{term.ipa}</Text><Text className="syl">{term.syllables.join(' · ')}</Text></View>
          <Text className="hint"><Text className="lbl">{UI.sayLike[lang]}</Text>{term.sayLike[lang]}</Text>
        </View>

        <RealMedia key={term.id} media={MEDIA[term.id]} lang={lang} />

        <View className="block"><Text className="h2">{UI.howTo[lang]}</Text><Text className="p">{term.description[lang]}</Text></View>
        {term.keyPoints[lang].length > 0 && (
          <View className="block"><Text className="h2">{UI.keyPoints[lang]}</Text>
            {term.keyPoints[lang].map((x) => <Text key={x} className="li">• {x}</Text>)}</View>
        )}
        {term.mistakes[lang].length > 0 && (
          <View className="block"><Text className="h2">{UI.mistakes[lang]}</Text>
            {term.mistakes[lang].map((x) => <Text key={x} className="li bad">• {x}</Text>)}</View>
        )}
        <View className="block">
          <View className="school-head">
            <Text className="h2">{UI.school[lang]}</Text>
            <View className="seg small">
              <View className={school === 'rad' ? 'on' : ''} onClick={() => switchSchool('rad')}>RAD</View>
              <View className={school === 'vaganova' ? 'on' : ''} onClick={() => switchSchool('vaganova')}>Vaganova</View>
            </View>
          </View>
          <Text className={note ? 'p' : 'p muted'}>{note ? note[lang] : UI.noSchoolNote[lang]}</Text>
        </View>
        {term.note && lang === 'zh' && <View className="block"><Text className="h2">{UI.noteLbl[lang]}</Text><Text className="p muted">{term.note}</Text></View>}
        <View className="block">
          <Text className="h2">{UI.sourcesLbl[lang]}</Text>
          {term.sources ? (
            <>
              <Text className="src">{UI.bookSrc[lang]} {term.sources.book}</Text>
              {term.sources.other?.map((x) => <Text key={x} className="src">{x}</Text>)}
              {term.sources.web.map((u) => (
                <Text key={u} className="src link" onClick={() => Taro.setClipboardData({ data: u })}>{u.replace(/^https?:\/\/(www\.)?/, '')}</Text>
              ))}
            </>
          ) : <Text className="src">{UI.unchecked[lang]}</Text>}
        </View>
        {kids.length > 0 && (
          <View className="block"><Text className="h2">{UI.variants[lang]}（{kids.length}）</Text>
            <View className="list compact">{kids.map((t) => <Row key={t.id} t={t} lang={lang} />)}</View></View>
        )}
      </View>
      <Text className="foot">{UI.draft[lang]}</Text>
    </View>
  )
}
