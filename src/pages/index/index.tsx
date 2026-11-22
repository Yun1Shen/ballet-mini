import { useMemo, useState } from 'react'
import { useDidShow } from '@tarojs/taro'
import { Input, ScrollView, Text, View } from '@tarojs/components'
import { CATS, UI } from '../../lib/i18n'
import { search } from '../../lib/search'
import { INDEX, ROOTS, groupResults } from '../../lib/data'
import { getLang, setLang as saveLang } from '../../lib/store'
import type { Lang } from '../../lib/types'
import { Row } from '../../components/Row'
import './index.css'

export default function Index() {
  const [lang, setLang] = useState<Lang>(getLang)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [tier, setTier] = useState('')
  useDidShow(() => setLang(getLang()))

  const switchLang = (l: Lang) => { saveLang(l); setLang(l) }
  const list = useMemo(() => {
    const base = groupResults(q.trim() ? search(INDEX, q) : ROOTS)
    return base.filter(({ term }) => (!cat || term.category === cat) && (!tier || term.tier === tier))
  }, [q, cat, tier])
  const cats = Object.keys(CATS).filter((c) => ROOTS.some((t) => t.category === c))

  return (
    <View className="app">
      <View className="top">
        <View className="brand"><Text className="mark">Lexique</Text><Text className="tag">{UI.tagline[lang]}</Text></View>
        <View className="seg">
          <View className={lang === 'zh' ? 'on' : ''} onClick={() => switchLang('zh')}>中文</View>
          <View className={lang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>EN</View>
        </View>
      </View>
      <Input className="search" value={q} onInput={(e) => setQ(e.detail.value)} placeholder={UI.searchPh[lang]} confirmType="search" />
      <View className="chips">
        {['', 'A', 'B', 'C'].map((x) => (
          <View key={x} className={tier === x ? 'chip on' : 'chip'} onClick={() => setTier(x)}>{x ? UI['tier' + x][lang] : UI.all[lang]}</View>
        ))}
      </View>
      <ScrollView scrollX className="chips scroll" enableFlex>
        <View className={!cat ? 'chip on' : 'chip'} onClick={() => setCat('')}>{UI.all[lang]}</View>
        {cats.map((c) => <View key={c} className={cat === c ? 'chip on' : 'chip'} onClick={() => setCat(c)}>{CATS[c][lang]}</View>)}
      </ScrollView>
      <Text className="count-line">{list.length} {q.trim() ? UI.results[lang] : UI.terms[lang]}</Text>
      {list.length === 0 ? <Text className="empty">{UI.noResults[lang]}</Text> : (
        <View className="list">{list.map(({ term, match }) => <Row key={term.id} t={term} match={match} lang={lang} />)}</View>
      )}
      <Text className="foot">{UI.draft[lang]}</Text>
    </View>
  )
}

