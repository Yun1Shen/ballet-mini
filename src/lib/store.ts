import Taro from '@tarojs/taro'
import type { Lang, School } from './types'

const get = (k: string, d: string) => { try { return (Taro.getStorageSync(k) as string) || d } catch { return d } }
const set = (k: string, v: string) => { try { Taro.setStorageSync(k, v) } catch { /* ignore */ } }

export const getLang = (): Lang => (get('lang', 'zh') === 'en' ? 'en' : 'zh')
export const setLang = (l: Lang) => set('lang', l)
export const getSchool = (): School => (get('school', 'rad') === 'vaganova' ? 'vaganova' : 'rad')
export const setSchool = (s: School) => set('school', s)
