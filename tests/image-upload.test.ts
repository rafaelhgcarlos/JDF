// @vitest-environment node

import { afterEach, expect, it, vi } from 'vitest'
import { onRequest } from '../functions/api/images'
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

function submit(file = new File([Uint8Array.of(255, 216, 255, 224)], 'teste.jpg', { type: 'image/jpeg' }), token = 'teste') {
  const form = new FormData()
  form.set('file', file)
  form.set('alt', 'Nova')
  return onRequest({ env, request: new Request(url, {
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
    if (init?.method === 'PATCH') return Response.json({}, { status: writeStatus })
    return Response.json(document)
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => vi.unstubAllGlobals())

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
  const write = fake.mock.calls.findIndex(([, init]) => init?.method === 'PATCH')
  expect(fake.mock.calls[write]?.[0]).toContain('currentDocument.updateTime=')
  expect(Object.keys(JSON.parse(String(fake.mock.calls[write]?.[1]?.body)).fields).sort()).toEqual(Object.keys(next).sort())
  expect(fake.mock.calls.findIndex(([address, init]) => address.endsWith('/old') && init?.method === 'DELETE')).toBeGreaterThan(write)
})

it('preserva a imagem anterior quando o envio falha', async () => {
  const fake = services({ uploadStatus: 500 })
  expect((await submit()).status).toBe(502)
  expect(fake.mock.calls.some(([, init]) => ['PATCH', 'DELETE'].includes(init?.method ?? ''))).toBe(false)
  const response = await onRequest({ env, request: new Request(url, { headers: { Authorization: 'Bearer teste' } }) })
  expect(await response.json()).toEqual(old)
})

it('limpa somente o novo arquivo quando a gravação perde uma disputa', async () => {
  const fake = services({ writeStatus: 412 })
  expect((await submit()).status).toBe(409)
  expect(fake.mock.calls.filter(([, init]) => init?.method === 'DELETE').map(([address]) => address))
    .toEqual(['https://api.imagekit.io/v1/files/new'])
})
