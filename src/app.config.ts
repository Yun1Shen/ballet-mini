import subpackages from './subpackages.json'

export default defineAppConfig({
  pages: ['pages/index/index', 'pages/term/index'],
  subpackages,
  window: {
    backgroundTextStyle: 'dark',
    backgroundColor: '#F7F6F9',
    navigationBarBackgroundColor: '#F7F6F9',
    navigationBarTitleText: 'Lexique',
    navigationBarTextStyle: 'black',
  },
})
