const cloud = require('wx-server-sdk')
const assetPaths = new Set(require('./assets.json'))

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async function ({ paths } = {}) {
  const { APPID, OPENID } = cloud.getWXContext()
  if (!OPENID || APPID !== process.env.LEXIQUE_APP_ID) {
    return { error: 'FORBIDDEN' }
  }
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > 50 || paths.some(path => !assetPaths.has(path))) {
    return { error: 'UNKNOWN_MEDIA' }
  }

  const prefix = process.env.LEXIQUE_FILE_PREFIX
  if (!prefix?.startsWith('cloud://')) throw new Error('Missing Lexique storage directory')

  const pathById = new Map(paths.map(path => [`${prefix}/${path}`, path]))
  const { fileList } = await cloud.getTempFileURL({
    fileList: [...pathById.keys()].map(fileID => ({ fileID, maxAge: 3600 })),
  })
  const urls = {}
  for (const { fileID, tempFileURL } of fileList) {
    const path = pathById.get(fileID)
    if (path && tempFileURL?.startsWith('https://')) urls[path] = tempFileURL
  }
  return { urls }
}
