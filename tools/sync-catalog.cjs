const { copyFileSync, writeFileSync, existsSync } = require('node:fs')
const { join, resolve } = require('node:path')
const { createRequire } = require('node:module')

const web = resolve(process.argv[2] || join(__dirname, '../../ballet-app'))
const { buildSync } = createRequire(join(web, 'package.json'))('esbuild')
const { outputFiles: [bundle] } = buildSync({
  stdin: {
    contents: "export { TERM_VIDEOS } from './src/videos'; export { TERM_PHOTOS } from './src/photos'; export { PUBLIC_TERMS } from './src/catalog'",
    resolveDir: web,
  },
  bundle: true, platform: 'node', format: 'cjs', write: false,
})
const manifest = { exports: {} }
new Function('module', 'exports', bundle.text)(manifest, manifest.exports)
const { TERM_VIDEOS, TERM_PHOTOS, PUBLIC_TERMS: terms } = manifest.exports
const publicIds = new Set([...Object.keys(TERM_VIDEOS), ...Object.keys(TERM_PHOTOS)])
const termIds = new Set(terms.map(({ id }) => id))
for (const id of publicIds) if (!termIds.has(id)) throw new Error('A media entry has no matching term: ' + id)
const mediaPaths = new Set()
const media = Object.fromEntries(terms.filter(({ id }) => publicIds.has(id)).map(({ id }) => {
  const video = TERM_VIDEOS[id]
  const photos = TERM_PHOTOS[id]
  const clips = video ? [video, ...(video.alternatives || [])] : []
  const paths = [
    ...clips.flatMap(clip => ['videos/' + clip.file, 'videos/' + clip.poster]),
    ...(photos?.images || []).map(photo => 'photos/' + photo.file),
  ]
  for (const path of paths) {
    if (!existsSync(join(web, 'public', path))) throw new Error('Missing asset: ' + path)
    mediaPaths.add(path)
  }
  return [id, { video, photos }]
}))
writeFileSync(join(__dirname, '../src/data/public-catalog.json'), JSON.stringify({ terms, media }) + '\n')
writeFileSync(join(__dirname, '../cloudfunctions/lexiqueMediaUrls/assets.json'), JSON.stringify([...mediaPaths].sort(), null, 2) + '\n')
copyFileSync(join(web, 'src/catalog-groups.ts'), join(__dirname, '../src/lib/catalog-groups.ts'))
copyFileSync(join(web, 'src/term-display.ts'), join(__dirname, '../src/lib/term-display.ts'))
console.log(`Synced ${terms.length} public terms from the web app.`)
