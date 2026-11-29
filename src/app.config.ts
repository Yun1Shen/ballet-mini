export default defineAppConfig({
  pages: ['pages/index/index'],
  subPackages: [
    { root: 'pages/term', pages: ['index'] },
  ],
  window: {
    backgroundTextStyle: 'dark',
    backgroundColor: '#F7F6F9',
    navigationBarBackgroundColor: '#F7F6F9',
    navigationBarTitleText: '芭蕾术语',
    navigationBarTextStyle: 'black',
  },
})
