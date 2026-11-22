import { useState } from 'react'
import Taro from '@tarojs/taro'
import { Image, Text, Video, View } from '@tarojs/components'
import { mediaUrl, type Media } from '../lib/media'
import type { Lang } from '../lib/types'

export function RealMedia({ media, lang }: { media: Media; lang: Lang }) {
  const [kind, setKind] = useState<'video' | 'photo'>(media.photos ? 'photo' : 'video')
  const [photoIndex, setPhotoIndex] = useState(0)
  const [clipIndex, setClipIndex] = useState(0)
  const [videoError, setVideoError] = useState(false)
  const clips = media.video ? [media.video, ...(media.video.alternatives ?? [])] : []
  const images = media.photos?.images ?? []
  const clip = clips[clipIndex]
  const image = images[photoIndex]
  const urls = images.map(({ file }) => mediaUrl('photos/' + file))
  return (
    <View className="real-media">
      {clip && image && <View className="chips media-options">
        <View className={kind === 'photo' ? 'chip on' : 'chip'} onClick={() => setKind('photo')}>{lang === 'zh' ? '实拍照片' : 'Photos'}</View>
        <View className={kind === 'video' ? 'chip on' : 'chip'} onClick={() => setKind('video')}>{lang === 'zh' ? '真人视频' : 'Video'}</View>
      </View>}
      {kind === 'photo' && image ? <>
        <Image className="real-photo" mode="widthFix" src={urls[photoIndex]} aria-label={image.label[lang]}
          onClick={() => Taro.previewImage({ current: urls[photoIndex], urls })} />
        <Text className="media-caption">{image.label[lang]}</Text>
        {images.length > 1 && <View className="chips media-options">
          {images.map((item, index) => <View key={item.file} className={photoIndex === index ? 'chip on' : 'chip'}
            onClick={() => setPhotoIndex(index)}>{item.label[lang]}</View>)}
        </View>}
        {media.photos?.note && <Text className="media-caption">{media.photos.note[lang]}</Text>}
      </> : clip && <>
        {clips.length > 1 && <View className="chips media-options">
          {clips.map((item, index) => <View key={item.file} className={clipIndex === index ? 'chip on' : 'chip'}
            onClick={() => { if (index !== clipIndex) setVideoError(false); setClipIndex(index) }}>{item.title?.[lang]}</View>)}
        </View>}
        <Video key={clip.file} className="real-video" src={mediaUrl('videos/' + clip.file)}
          poster={mediaUrl('videos/' + clip.poster)} controls onError={() => setVideoError(true)} />
        <Text className="media-caption">{videoError ? (lang === 'zh' ? '视频暂时无法加载。' : 'Could not load video.') : clip.note[lang]}</Text>
      </>}
    </View>
  )
}
