import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { catalogProducts } from '../dist/catalog-data.js'

const dist = new URL('../dist/', import.meta.url)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
}
const files = await readdir(dist, { recursive: true, withFileTypes: true })
const paths = files.filter(file => file.isFile())
  .map(file => file.parentPath.slice(decodeURIComponent(dist.pathname).length) + '/' + file.name)
  .map(path => path.replace(/^\/+/, ''))
  .filter(path => !path.startsWith('server/') && Object.hasOwn(types, extname(path)))
  .sort()

// Sites supports a self-contained Worker. Keep the existing storefront files editable on disk.
const assets = await Promise.all(paths.map(async path => [
  '/' + path,
  [types[extname(path)], (await readFile(new URL(path, dist))).toString('base64')]
]))
const products = catalogProducts.map(({ id, name, price, sizes }) => [id, { id, name, price, sizes }])
const [telegram, worker] = await Promise.all(
  ['./telegram.mjs', './worker.mjs'].map(path => readFile(new URL(path, import.meta.url), 'utf8'))
)
await mkdir(new URL('server/', dist), { recursive: true })
await writeFile(new URL('server/index.js', dist),
  'const files = new Map(' + JSON.stringify(assets) + ')\n' +
  'const products = new Map(' + JSON.stringify(products) + ')\n' + telegram + '\n' + worker)
