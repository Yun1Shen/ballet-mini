import { PropsWithChildren } from 'react'
import Taro, { useLaunch } from '@tarojs/taro'

import './app.css'

function App({ children }: PropsWithChildren<any>) {
  useLaunch(() => {
    if (process.env.TARO_ENV === 'weapp') {
      Taro.setInnerAudioOption({ obeyMuteSwitch: false }).catch(() => {})
    }
  })

  // children 是将要会渲染的页面
  return children
}
  


export default App
