import { useEffect, useMemo, useState } from 'react'
import Taro from '@tarojs/taro'
import { Image, Text, Video, View } from '@tarojs/components'
import { UI } from '../lib/i18n'
import { resolveMediaUrls, type Media } from '../lib/media'
import type { Lang } from '../lib/types'

const photoPath = (file: string) => `photos/${file}`
const videoPath = (file: string) => `videos/${file}`

export function RealMedia({ media, lang }: { media: Media; lang: Lang }) {
  const [kind, setKind] = useState<'video' | 'photo'>(media.photos ? 'photo' : 'video')
  const [photoIndex, setPhotoIndex] = useState(0)
  const [clipIndex, setClipIndex] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [sources, setSources] = useState<ReadonlyMap<string, string>>()
  const [failedUrl, setFailedUrl] = useState<string>()
  const { clips, images, paths } = useMemo(() => {
    const clips = media.video ? [media.video, ...(media.video.alternatives ?? [])] : []
    const images = media.photos?.images ?? []
    const paths = [
      ...images.map(({ file }) => photoPath(file)),
      ...clips.flatMap(({ file, poster }) => [videoPath(file), videoPath(poster)]),
    ]
    return { clips, images, paths }
  }, [media])
  useEffect(() => {
    if (paths.length === 0) return
    let active = true
    resolveMediaUrls(paths).then(urls => {
      if (active) setSources(urls)
    }).catch(() => {
      if (active) setSources(new Map())
    })
    return () => { active = false }
  }, [paths, attempt])

  const clip = clips[clipIndex]
  const image = images[photoIndex]
  const isPhoto = kind === 'photo' && Boolean(image)
  const path = isPhoto && image ? photoPath(image.file) : clip && videoPath(clip.file)
  const url = path ? sources?.get(path) : undefined
  const hasError = Boolean(sources) && (!url || failedUrl === url)
  const retry = () => {
    setSources(undefined)
    setFailedUrl(undefined)
    setAttempt(value => value + 1)
  }
  return (
    <View className="real-media">
      {clip && image && <View className="chips media-options">
        <View className={kind === 'photo' ? 'chip on' : 'chip'} onClick={() => setKind('photo')}>{lang === 'zh' ? '实拍照片' : 'Photos'}</View>
        <View className={kind === 'video' ? 'chip on' : 'chip'} onClick={() => setKind('video')}>{lang === 'zh' ? '真人视频' : 'Video'}</View>
      </View>}
      {isPhoto && image ? <>
        {url && !hasError && <Image key={url} className="real-photo" mode="widthFix" src={url} aria-label={image.label[lang]}
          onError={() => setFailedUrl(url)}
          onClick={() => Taro.previewImage({ current: url, urls: images.map(item => sources?.get(photoPath(item.file))).filter((value): value is string => Boolean(value)) })} />}
        <Text className="media-caption">{image.label[lang]}</Text>
        {images.length > 1 && <View className="chips media-options">
          {images.map((item, index) => <View key={item.file} className={photoIndex === index ? 'chip on' : 'chip'}
            onClick={() => { if (index !== photoIndex) setFailedUrl(undefined); setPhotoIndex(index) }}>{item.label[lang]}</View>)}
        </View>}
        {media.photos?.note && <Text className="media-caption">{media.photos.note[lang]}</Text>}
      </> : clip && <>
        {clips.length > 1 && <View className="chips media-options">
          {clips.map((item, index) => <View key={item.file} className={clipIndex === index ? 'chip on' : 'chip'}
            onClick={() => { if (index !== clipIndex) setFailedUrl(undefined); setClipIndex(index) }}>{item.title?.[lang]}</View>)}
        </View>}
        {url && !hasError && <Video key={url} className="real-video" src={url}
          poster={sources?.get(videoPath(clip.poster))} controls onError={() => setFailedUrl(url)} />}
        {!hasError && <Text className="media-caption">{clip.note[lang]}</Text>}
      </>}
      {path && !sources && <Text className="media-caption">{lang === 'zh' ? '正在加载示范…' : 'Loading demonstration…'}</Text>}
      {path && hasError && <View className="media-options">
        <Text className="media-caption">{lang === 'zh' ? '示范暂时无法加载。' : 'Could not load the demonstration.'}</Text>
        <View className="chip" onClick={retry}>{lang === 'zh' ? '重试' : 'Retry'}</View>
      </View>}
      {path && <View className="media-rights">
        <Text className="media-rights-title">{UI.mediaRightsTitle[lang]}</Text>
        <Text>{UI.mediaRights[lang]}</Text>
      </View>}
    </View>
  )
}
