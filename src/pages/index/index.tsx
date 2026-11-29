import { useMemo, useState } from 'react'
import { useDidShow } from '@tarojs/taro'
import { Input, ScrollView, Text, View } from '@tarojs/components'
import { CATS, UI } from '../../lib/i18n'
import { search } from '../../lib/search'
import { browseSection, groupBySection } from '../../lib/catalog-groups'
import { INDEX, ROOTS, groupResults } from '../../lib/data'
import { getLang, setLang as saveLang } from '../../lib/store'
import type { Lang } from '../../lib/types'
import { Row } from '../../components/Row'
import './index.css'

const BROWSE_FILTERS = groupBySection(ROOTS.map(term => ({ term })), false)

export default function Index() {
  const [lang, setLang] = useState<Lang>(getLang)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  useDidShow(() => setLang(getLang()))

  const switchLang = (l: Lang) => { saveLang(l); setLang(l) }
  const list = useMemo(() => {
    const base = groupResults(q.trim() ? search(INDEX, q) : ROOTS)
    return base.filter(({ term }) => !cat || (browseSection(term)?.id ?? term.category) === cat)
  }, [q, cat])
  const sections = groupBySection(list, !q.trim())

  return (
    <View className="app">
      <View className="top">
        <View className="brand"><View className="mark" /><Text className="tag">{UI.tagline[lang]}</Text></View>
        <View className="seg">
          <View className={lang === 'zh' ? 'on' : ''} onClick={() => switchLang('zh')}>中文</View>
          <View className={lang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>EN</View>
        </View>
      </View>
      <Input className="search" value={q} onInput={(e) => setQ(e.detail.value)} placeholder={UI.searchPh[lang]} confirmType="search" />
      <ScrollView scrollX className="chips scroll" enableFlex>
        <View className={!cat ? 'chip on' : 'chip'} onClick={() => setCat('')}>{UI.all[lang]}</View>
        {BROWSE_FILTERS.map(({ key, label }) => <View key={key} className={cat === key ? 'chip on' : 'chip'} onClick={() => setCat(key)}>{label?.[lang] ?? CATS[key]?.[lang] ?? key}</View>)}
      </ScrollView>
      <Text className="count-line">{list.length} {q.trim() ? UI.results[lang] : UI.terms[lang]}</Text>
      {list.length === 0 ? <Text className="empty">{UI.noResults[lang]}</Text> : sections.map(({ key, label, items }) => (
        <View className="browse-section" key={key}>
          <Text className="browse-section-title">{label?.[lang] ?? CATS[key]?.[lang] ?? key}</Text>
          <View className="list">{items.map(({ term, match }) => <Row key={term.id} t={term} match={match} lang={lang} />)}</View>
        </View>
      ))}
      <Text className="foot">{UI.draft[lang]}</Text>
    </View>
  )
}

