import { defineConfig, type UserConfigExport } from '@tarojs/cli'
import TsconfigPathsPlugin from 'tsconfig-paths-webpack-plugin'
import devConfig from './dev'
import prodConfig from './prod'
import catalog from '../src/data/public-catalog.json'
import { subpackages } from './packs'
import { compactAudio } from './compact-audio'

const pronunciationIds = new Set(catalog.terms.map(term => ('audioId' in term ? term.audioId : term.id) ?? term.id))
const pronunciationAssets = [...pronunciationIds].flatMap(id => {
  const pack = subpackages.find(({ root }) => root.slice('audio-'.length).includes(id[0]))?.root ?? 'audio-a'
  return [`${id}.m4a`, `${id}_slow.m4a`].map(file => ({
    from: `audio-packs/${pack}/audio/${file}`,
    to: `dist/pages/term/audio/${file}`,
    transform: compactAudio,
  }))
})

// https://taro-docs.jd.com/docs/next/config#defineconfig-辅助函数
export default defineConfig<'webpack5'>(async (merge) => {
  const cloudMediaEnv = process.env.TARO_ENV === 'weapp' ? process.env.TARO_APP_CLOUDBASE_ENV?.trim() || '' : ''
  const baseConfig: UserConfigExport<'webpack5'> = {
    projectName: 'ballet-mini',
    date: '2026-10-23',
    designWidth: 750,
    deviceRatio: {
      640: 2.34 / 2,
      750: 1,
      375: 2,
      828: 1.81 / 2
    },
    sourceRoot: 'src',
    outputRoot: 'dist',
    plugins: [],
    defineConstants: {
      __LEXIQUE_MEDIA_ORIGIN__: JSON.stringify(process.env.LEXIQUE_MEDIA_ORIGIN || 'https://ballet-lexique-sy-20261114.shenyun06180818.chatgpt.site'),
      __LEXIQUE_CLOUDBASE_ENV__: JSON.stringify(cloudMediaEnv),
    },
    copy: {
      patterns: pronunciationAssets,
      options: {
      }
    },
    framework: 'react',
    compiler: 'webpack5',
    cache: {
      enable: false // Webpack 持久化缓存配置，建议开启。默认配置请参考：https://docs.taro.zone/docs/config-detail#cache
    },
    mini: {
      postcss: {
        pxtransform: {
          enable: true,
          config: {

          }
        },
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
          config: {
            namingPattern: 'module', // 转换模式，取值为 global/module
            generateScopedName: '[name]__[local]___[hash:base64:5]'
          }
        }
      },
      webpackChain(chain) {
        chain.resolve.plugin('tsconfig-paths').use(TsconfigPathsPlugin)
      }
    },
    h5: {
      publicPath: '/',
      staticDirectory: 'static',
      output: {
        filename: 'js/[name].[hash:8].js',
        chunkFilename: 'js/[name].[chunkhash:8].js'
      },
      miniCssExtractPluginOption: {
        ignoreOrder: true,
        filename: 'css/[name].[hash].css',
        chunkFilename: 'css/[name].[chunkhash].css'
      },
      postcss: {
        autoprefixer: {
          enable: true,
          config: {}
        },
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
          config: {
            namingPattern: 'module', // 转换模式，取值为 global/module
            generateScopedName: '[name]__[local]___[hash:base64:5]'
          }
        }
      },
      webpackChain(chain) {
        chain.resolve.plugin('tsconfig-paths').use(TsconfigPathsPlugin)
      }
    },
    rn: {
      appName: 'taroDemo',
      postcss: {
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
        }
      }
    }
  }


  if (process.env.NODE_ENV === 'development') {
    // 本地开发构建配置（不混淆压缩）
    return merge({}, baseConfig, devConfig)
  }
  // 生产构建配置（默认开启压缩混淆等）
  return merge({}, baseConfig, prodConfig)
})
