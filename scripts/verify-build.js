import assert from 'node:assert/strict'
import { log } from 'node:console'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const output = 'dist'
const files = await readdir(output, { recursive: true })
const html = await readFile(join(output, 'index.html'), 'utf8')
const headers = await readFile(join(output, '_headers'), 'utf8')
assert.ok(headers.trim(), 'O arquivo _headers está vazio.')
assert.ok(!files.includes('404.html') && !files.includes('_redirects'), 'O worker do Pages trata as rotas e os códigos HTTP.')
if (files.includes('_worker.js')) {
  assert.ok(files.includes('jdf.png'), 'Imagem institucional ausente.')
  assert.match(html, /<meta name="robots" content="noindex/, 'A entrada do painel deve impedir indexação.')
  assert.ok(html.includes('<div id="root"></div>'), 'Template de pré-renderização inválido.')
  const worker = await readFile(join(output, '_worker.js'), 'utf8')
  assert.doesNotMatch(worker, /from\s*["']node:/, 'O worker deve funcionar sem APIs do Node.js.')
}
assert.ok(files.includes('favicon.webp'), 'O favicon oficial precisa estar no build de produção.')
assert.match(html, /<link rel="icon"[^>]+href="\/favicon\.webp"/, 'O HTML precisa apontar para o favicon oficial.')
assert.ok((await readFile(join(output, 'favicon.webp'))).length > 0, 'O favicon oficial não pode estar vazio.')

const assets = [...html.matchAll(/(?:src|href)="\/(assets\/[^"?#]+)"/g)].map(([, path]) => path)
assert.ok(assets.some((path) => path.endsWith('.js')), 'O HTML precisa carregar o JavaScript compilado.')
assert.ok(assets.some((path) => path.endsWith('.css')), 'O HTML precisa carregar o CSS compilado.')
for (const path of assets) {
  const content = await readFile(join(output, path))
  assert.ok(content.length > 0, `Asset vazio: ${path}`)
}

const unexpectedFile = /(?:^|[\\/])(?:\.(?:env|dev\.vars)(?:\.|$)|[^\\/]*\.(?:pem|key)$|(?:[^\\/]*[-_])?(?:service[-_]?account|firebase[-_]?adminsdk)[^\\/]*\.json$)/i
const credentialPattern = /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|"type"\s*:\s*"service_account"|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/
assert.ok(!files.some((path) => unexpectedFile.test(path)), 'O build contém um arquivo de ambiente ou credencial.')

for (const path of files.filter((path) => /\.(?:html|js|css|json|map|txt|svg)$/.test(path))) {
  const content = await readFile(join(output, path))
  assert.ok(!credentialPattern.test(content.toString()), `Possível credencial em ${path}.`)
  assert.ok(!content.includes('/dev/design-system'), `Rota exclusiva de desenvolvimento encontrada em ${path}.`)
  if (/\.(?:js|css)$/.test(path)) {
    log(`${path}: ${content.length} bytes, ${gzipSync(content).length} bytes gzip`)
  }
}
