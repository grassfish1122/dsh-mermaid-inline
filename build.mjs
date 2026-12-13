import { build } from 'esbuild'
import { mkdir, copyFile, readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const pkg = JSON.parse(await readFile('package.json', 'utf8'))
const engine = fileURLToPath(import.meta.resolve('mermaid/dist/mermaid.min.js'))
const payload = gzipSync(await readFile(engine), { level: 9 }).toString('base64')
const common = { bundle: true, target: 'chrome120', format: 'iife', write: false }
const frame = await build({ ...common, entryPoints: ['src/engine.js'] })
const define = { ENGINE_GZIP: JSON.stringify(payload), FRAME_SCRIPT: JSON.stringify(frame.outputFiles[0].text) }
await mkdir('dist', { recursive: true })
await copyFile('node_modules/mermaid/LICENSE', 'dist/Mermaid-LICENSE.txt')
await build({
  ...common, write: true, entryPoints: ['src/client.jsx'], outfile: 'dist/client.js',
  loader: { '.css': 'text' }, globalName: 'plugin',
  define,
  banner: { js: `window.__ModuleLoader__.load({ id: '${pkg.name}', factory(require) {\nconst React = require('react');` },
  footer: { js: 'return plugin; } });' },
})
if (process.argv.includes('--browser-test')) {
  await build({
    ...common, define, write: true, entryPoints: ['test/browser.js'], outfile: 'node_modules/.cache/mermaid-browser.js',
    globalName: 'suite',
  })
}
