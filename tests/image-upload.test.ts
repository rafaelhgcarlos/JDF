// @vitest-environment node

import { afterEach, expect, it, vi } from 'vitest'
import { once } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer as createHttpServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import { createServer as createViteServer } from 'vite'
import { onRequest } from '../functions/api/images'
import { devImageApi } from '../scripts/dev-image-api'
import { maxUploadBytes } from '../src/shared/images/image'

const env = { FIREBASE_PROJECT_ID: 'jdf-teste', FIREBASE_WEB_API_KEY: 'teste', IMAGEKIT_PRIVATE_KEY: 'teste' }
const url = 'https://jdf.example/api/images?folder=banners'
const old = { url: 'https://ik.example/old.jpg', fileId: 'old', width: 60, height: 40, alt: 'Anterior' }
const next = { ...old, fileId: 'new', url: 'https://ik.example/new.jpg', alt: 'Nova' }
const document = {
  updateTime: '2026-01-01T00:00:00Z',
  fields: { url: { stringValue: old.url }, fileId: { stringValue: old.fileId }, alt: { stringValue: old.alt },
    width: { integerValue: '60' }, height: { integerValue: '40' } },
}

function submit(file = new File([Uint8Array.of(255, 216, 255, 224)], 'teste.jpg', { type: 'image/jpeg' }), token = 'teste', endpoint = url) {
  const form = new FormData()
  form.set('file', file)
  form.set('alt', 'Nova')
  return onRequest({ env, request: new Request(endpoint, {
    method: 'POST', headers: { Authorization: token ? 'Bearer ' + token : '', 'X-Image-Id': 'old' }, body: form,
  }) })
}

function services({ authorized = true, identityStatus = 200, uploadStatus = 200, writeStatus = 200 } = {}) {
  const fetch = vi.fn(async (address: string, init?: RequestInit) => {
    if (address.includes('accounts:lookup')) return Response.json({ users: [{ localId: 'admin' }] }, { status: identityStatus })
    if (address.includes('/admins/')) return Response.json({ fields: { role: { stringValue: 'ADMIN' }, active: { booleanValue: authorized } } })
    if (address.includes('upload.imagekit.io')) return Response.json(next, { status: uploadStatus })
    if (address.endsWith('/details')) return Response.json({ filePath: '/jdf/design-system/banners/admin/foto.jpg' })
    if (address.includes('api.imagekit.io')) return new Response(null, { status: 204 })
    if (address.endsWith('/documents:commit') && init?.method === 'POST') return Response.json({}, { status: writeStatus })
    return Response.json(document)
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => vi.unstubAllGlobals())

it.each([['categorias', 'category'], ['marcas', 'brand']])('envia imagens de %s somente ao destino autorizado', async (folder, target) => {
  const endpoint = 'https://jdf.example/api/images?folder=' + folder + '&target=' + target
  const denied = services({ authorized: false })
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(403)
  expect(denied.mock.calls.some(([address]) => address.includes('imagekit.io'))).toBe(false)
  const active = services()
  expect((await submit(undefined, 'teste', endpoint.replace(folder, 'portfolio'))).status).toBe(405)
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(200)
  const upload = active.mock.calls.find(([address]) => address.includes('upload.imagekit.io'))
  expect((upload?.[1]?.body as FormData).get('folder')).toBe('/jdf/' + folder)
  expect(active.mock.calls.some(([address]) => address.includes('/imageDemos/') || address.endsWith(':commit'))).toBe(false)
})

it('envia fotos de serviços à pasta própria somente para administradores ativos', async () => {
  const endpoint = 'https://jdf.example/api/images?folder=servicos&target=service'
  const revoked = services({ authorized: false })
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(403)
  expect(revoked.mock.calls.some(([address]) => address.includes('imagekit.io'))).toBe(false)
  const active = services()
  const response = await submit(undefined, 'teste', endpoint)
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(next)
  const upload = active.mock.calls.find(([address]) => address.includes('upload.imagekit.io'))
  expect((upload?.[1]?.body as FormData).get('folder')).toBe('/jdf/servicos')
  expect(active.mock.calls.some(([address]) => address.includes('/imageDemos/') || address.endsWith(':commit'))).toBe(false)
})

it('reserva a pasta de banners ao envio autorizado, sem substituir imagens de outros banners', async () => {
  const endpoint = 'https://jdf.example/api/images?folder=banners&target=banner'
  const unauthorized = services({ authorized: false })
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(403)
  expect(unauthorized.mock.calls.some(([address]) => address.includes('imagekit.io'))).toBe(false)
  const active = services()
  expect((await submit(undefined, 'teste', endpoint.replace('folder=banners', 'folder=servicos'))).status).toBe(405)
  const response = await submit(undefined, 'teste', endpoint)
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(next)
  const upload = active.mock.calls.find(([address]) => address.includes('upload.imagekit.io'))
  expect((upload?.[1]?.body as FormData).get('folder')).toBe('/jdf/banners')
  expect(active.mock.calls.some(([address, init]) => address.includes('/imageDemos/') || init?.method === 'DELETE')).toBe(false)
})

it('protege o envio de portfólio e mantém o arquivo anterior em caso de falha', async () => {
  const endpoint = 'https://jdf.example/api/images?folder=portfolio&target=portfolio'
  const denied = services({ authorized: false })
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(403)
  expect(denied.mock.calls.some(([address]) => address.includes('imagekit.io'))).toBe(false)
  const failure = services({ uploadStatus: 500 })
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(502)
  expect(failure.mock.calls.some(([address, init]) => address.includes('/imageDemos/') || address.endsWith(':commit') || init?.method === 'DELETE')).toBe(false)
  const active = services()
  expect((await submit(undefined, 'teste', endpoint.replace('folder=portfolio', 'folder=banners'))).status).toBe(405)
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(200)
  const upload = active.mock.calls.find(([address]) => address.includes('upload.imagekit.io'))
  expect((upload?.[1]?.body as FormData).get('folder')).toBe('/jdf/portfolio')
})

it('protege a pasta institucional e não modifica a fotografia da versão publicada durante o envio', async () => {
  const endpoint = 'https://jdf.example/api/images?folder=institucional&target=institutional'
  const denied = services({ authorized: false })
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(403)
  expect(denied.mock.calls.some(([address]) => address.includes('imagekit.io'))).toBe(false)
  const active = services()
  expect((await submit(undefined, 'teste', endpoint.replace('folder=institucional', 'folder=banners'))).status).toBe(405)
  expect((await submit(undefined, 'teste', endpoint)).status).toBe(200)
  const upload = active.mock.calls.find(([address]) => address.includes('upload.imagekit.io'))
  expect((upload?.[1]?.body as FormData).get('folder')).toBe('/jdf/institucional')
  expect(active.mock.calls.some(([address, init]) => address.endsWith(':commit') || init?.method === 'DELETE')).toBe(false)
})

it('envia fotos pela rota HTTP do Vite sem depender do servidor na porta 8788', async () => {
  const root = mkdtempSync(join(tmpdir(), 'jdf-image-api-test-'))
  writeFileSync(join(root, '.env'), Object.entries(env).map(([key, value]) => key + '=' + value).join('\n'))
  const vite = await createViteServer({
    root, configFile: false, plugins: [devImageApi()], appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
  })
  const server = createHttpServer(vite.middlewares)
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const endpoint = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/images?folder=servicos&target=service'
    const clientFetch = globalThis.fetch
    const upstream = services()
    const denied = await clientFetch(endpoint, { method: 'POST' })
    expect(denied.status).toBe(401)
    expect(upstream).not.toHaveBeenCalled()
    expect(vite.config.env).not.toHaveProperty('IMAGEKIT_PRIVATE_KEY')

    const form = new FormData()
    form.set('file', new File([Uint8Array.of(255, 216, 255, 224)], 'teste.jpg', { type: 'image/jpeg' }))
    form.set('alt', 'Nova')
    const uploaded = await clientFetch(endpoint, {
      method: 'POST', headers: { Authorization: 'Bearer teste' }, body: form,
    })
    expect(uploaded.status).toBe(200)
    expect(await uploaded.json()).toEqual(next)
    const upload = upstream.mock.calls.find(([address]) => address.includes('upload.imagekit.io'))
    expect((upload?.[1]?.body as FormData).get('folder')).toBe('/jdf/servicos')
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await vite.close()
    rmSync(root, { recursive: true, force: true })
  }
})

it('bloqueia token ausente, token inválido e administrador revogado', async () => {
  const absent = services()
  expect((await submit(undefined, '')).status).toBe(401)
  expect(absent).not.toHaveBeenCalled()
  const invalid = services({ identityStatus: 400 })
  expect((await submit()).status).toBe(401)
  expect(invalid).toHaveBeenCalledTimes(1)
  const revoked = services({ authorized: false })
  expect((await submit()).status).toBe(403)
  expect(revoked).toHaveBeenCalledTimes(2)
})

it('rejeita MIME falso e arquivo acima do limite antes de enviar', async () => {
  const fake = services()
  expect((await submit(new File(['falso'], 'a.jpg', { type: 'image/jpeg' }))).status).toBe(415)
  expect((await submit(new File([new Uint8Array(maxUploadBytes + 1)], 'a.jpg', { type: 'image/jpeg' }))).status).toBe(413)
  expect(fake.mock.calls.every(([address]) => !address.includes('imagekit.io'))).toBe(true)
})

it('salva somente metadados e limpa a imagem anterior após confirmar a substituição', async () => {
  const fake = services()
  const response = await submit()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(next)
  const write = fake.mock.calls.findIndex(([address]) => address.endsWith('/documents:commit'))
  const mutation = JSON.parse(String(fake.mock.calls[write]?.[1]?.body)).writes[0]
  expect(mutation.currentDocument).toEqual({ updateTime: document.updateTime })
  expect(Object.keys(mutation.update.fields).sort()).toEqual(Object.keys(next).sort())
  expect(fake.mock.calls.findIndex(([address, init]) => address.endsWith('/old') && init?.method === 'DELETE')).toBeGreaterThan(write)
})

it('preserva a imagem anterior quando o envio falha', async () => {
  const fake = services({ uploadStatus: 500 })
  expect((await submit()).status).toBe(502)
  expect(fake.mock.calls.some(([address, init]) => address.endsWith('/documents:commit') || init?.method === 'DELETE')).toBe(false)
  const response = await onRequest({ env, request: new Request(url, { headers: { Authorization: 'Bearer teste' } }) })
  expect(await response.json()).toEqual(old)
})

it('limpa somente o novo arquivo quando a gravação perde uma disputa', async () => {
  const fake = services({ writeStatus: 412 })
  expect((await submit()).status).toBe(409)
  expect(fake.mock.calls.filter(([, init]) => init?.method === 'DELETE').map(([address]) => address))
    .toEqual(['https://api.imagekit.io/v1/files/new'])
})

it('confirma a troca após um erro de transporte se o Firestore já gravou a imagem', async () => {
  const fake = services()
  const originalFetch = fake.getMockImplementation()!
  let persisted = false
  fake.mockImplementation(async (address, init) => {
    if (address.endsWith('/documents:commit')) {
      persisted = true
      throw new Error('Resposta da gravação perdida')
    }
    if (persisted && address.includes('/imageDemos/')) {
      return Response.json({ ...document, fields: { ...document.fields, fileId: { stringValue: next.fileId } } })
    }
    return originalFetch(address, init)
  })
  const response = await submit()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(next)
  expect(fake.mock.calls.filter(([, init]) => init?.method === 'DELETE').map(([address]) => address))
    .toEqual(['https://api.imagekit.io/v1/files/old'])
})
