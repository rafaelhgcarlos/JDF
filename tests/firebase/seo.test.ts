import { readFileSync } from 'node:fs'
import { assertFails } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { publicReader } from '../../functions/public-data'
import { handle, sitemap } from '../../functions/worker'
import { saveService, serviceFields } from '@/modules/services/service-store'
import type { Service } from '@/modules/services/service-store'
import { rulesSuite } from './rules-fixtures'

const suite = rulesSuite()

it('renova a vitrine após publicação, edição e arquivamento e mantém o rascunho privado', async () => {
  await suite.seedAdmin()
  const db = collection(suite.admin(), 'services').firestore
  const revision = doc(suite.visitor(), 'settings/revision')
  await assertFails(setDoc(revision, { updatedAt: serverTimestamp() }))
  const fields = { ...serviceFields(), slug: 'teste', name: 'Serviço fictício' }
  const id = await saveService(fields, 'DRAFT', undefined, db)
  expect((await getDocFromServer(revision)).exists()).toBe(false)
  const current = async () => ({ id, ...(await getDocFromServer(doc(db, 'services', id))).data() } as Service)
  const cache = new Map<string, Response>()
  const read = publicReader('http://127.0.0.1:8080/v1/projects/demo-jdf/databases/(default)/documents', {
    async match(key) { return cache.get(key instanceof Request ? key.url : String(key))?.clone() },
    async put(key, value) { cache.set(key instanceof Request ? key.url : String(key), value.clone()) },
  })
  const url = new URL('https://jdfmateriais.com.br/servicos/teste')
  const refresh = () => {
    for (const key of cache.keys()) if (key.endsWith('/revision')) cache.delete(key)
    return read(url)
  }
  const env = { ASSETS: { fetch: async () => new Response(readFileSync('index.html', 'utf8')) } }
  const page = () => handle(new Request(url), env, read, true)
  expect((await page()).status).toBe(404)
  expect(sitemap(await read(url))).not.toContain(url.href)
  await saveService(fields, 'PUBLISHED', await current(), db)
  expect(sitemap(await refresh())).toContain(url.href)
  expect((await page()).status).toBe(200)
  await saveService({ ...fields, summary: 'Resumo editado' }, 'PUBLISHED', await current(), db)
  expect((await refresh()).services[0]?.summary).toBe('Resumo editado')
  expect(await (await page()).text()).toContain('Resumo editado')
  await saveService(fields, 'ARCHIVED', await current(), db)
  expect(sitemap(await refresh())).not.toContain(url.href)
  expect((await page()).status).toBe(404)
  expect((await read(url)).services).toHaveLength(0)
})
