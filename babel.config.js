// babel-preset-taro 更多选项和默认值：
// https://docs.taro.zone/docs/next/babel-config
module.exports = {
  presets: [
    ['taro', {
      framework: 'react',
      ts: true,
      compiler: 'webpack5',
      // Use Taro's mobile baseline for WeChat's preview parser, not the web Browserslist.
      ...(process.env.TARO_ENV === 'weapp' ? { targets: { ios: '9', android: '5' } } : {}),
    }]
  ]
}
