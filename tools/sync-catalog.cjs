const { readFileSync, writeFileSync, existsSync } = require('node:fs')
const { join, resolve } = require('node:path')
const { createRequire } = require('node:module')

const web = resolve(process.argv[2] || join(__dirname, '../../ballet-app'))
const { buildSync } = createRequire(join(web, 'package.json'))('esbuild')
const { outputFiles: [bundle] } = buildSync({
  stdin: {
    contents: "export { TERM_VIDEOS } from './src/videos'; export { TERM_PHOTOS } from './src/photos'",
    resolveDir: web,
  },
  bundle: true, platform: 'node', format: 'cjs', write: false,
})
const manifest = { exports: {} }
new Function('module', 'exports', bundle.text)(manifest, manifest.exports)
const { TERM_VIDEOS, TERM_PHOTOS } = manifest.exports
const original = JSON.parse(readFileSync(join(web, 'src/data/terms.json'), 'utf8'))
const publicIds = new Set([...Object.keys(TERM_VIDEOS), ...Object.keys(TERM_PHOTOS)])
const terms = original.filter(term => publicIds.has(term.id))
if (terms.length !== publicIds.size) throw new Error('A media entry has no matching term')
const media = Object.fromEntries(terms.map(({ id }) => {
  const video = TERM_VIDEOS[id]
  const photos = TERM_PHOTOS[id]
  const clips = video ? [video, ...(video.alternatives || [])] : []
  const paths = [
    ...clips.flatMap(clip => ['videos/' + clip.file, 'videos/' + clip.poster]),
    ...(photos?.images || []).map(photo => 'photos/' + photo.file),
  ]
  for (const path of paths) {
    if (!existsSync(join(web, 'public', path))) throw new Error('Missing asset: ' + path)
  }
  return [id, { video, photos }]
}))
writeFileSync(join(__dirname, '../src/data/public-catalog.json'), JSON.stringify({ terms, media }) + '\n')
console.log(`Synced ${terms.length} public terms from the web app.`)
