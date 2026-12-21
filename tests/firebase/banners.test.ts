import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { bannerFields, visibleBanners } from '@/modules/banners/banner-model'
import { archiveBanner, duplicateBanner, getBanner, listBanners, listPublishedBanners, reorderBanners, saveBanner } from '@/modules/banners/banner-store'
import { newContent, rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()
const adminDb = () => collection(suite.admin(), 'banners').firestore
const visitorDb = () => collection(suite.visitor(), 'banners').firestore
const fields = { ...bannerFields(), title: 'Banner fictício', subtitle: 'Descrição fictícia', destination: '/servicos',
  alignment: 'right' as const, overlay: 82 }

it('salva, publica, reordena e mantém a ordem após nova leitura, duplica como rascunho e arquiva', async () => {
  await suite.seedAdmin()
  const db = adminDb()
  const visitor = visitorDb()
  const first = await saveBanner(fields, 'PUBLISHED', undefined, db)
  const second = await saveBanner({ ...fields, title: 'Segundo fictício' }, 'PUBLISHED', undefined, db)
  const list = await listBanners(db)
  expect(list.map(({ id }) => id)).toEqual([first, second])
  await reorderBanners([list[1]!, list[0]!], db)
  const ordered = await listBanners(adminDb())
  expect(ordered.map(({ id, order }) => [id, order])).toEqual([[second, 0], [first, 1]])
  expect((await listPublishedBanners(visitor)).map(({ id }) => id)).toEqual([second, first])
  const copy = await duplicateBanner(ordered[0]!, db)
  const draft = (await getBanner(copy, db))!
  expect(draft).toMatchObject({ status: 'DRAFT', active: false, title: 'Segundo fictício (cópia)', alignment: 'right', overlay: 82 })
  await assertFails(getDocFromServer(doc(visitor, 'banners', copy)))
  await archiveBanner(ordered[0]!, db)
  expect((await listPublishedBanners(visitor)).map(({ id }) => id)).toEqual([first])
  await assertFails(getDocFromServer(doc(visitor, 'banners', second)))
  await assertFails(setDoc(doc(collection(visitor, 'banners')), newContent({ title: 'Sem permissão' })))
})

it('edita registros legados, remove campos opcionais e rejeita reordenação desatualizada', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'banners/legado': storedContent({ title: 'Legado' }) })
  const db = adminDb()
  const legacy = (await getBanner('legado', db))!
  const id = await saveBanner({ ...fields, startsAt: '2026-12-21T09:00', endsAt: '2026-12-21T10:00' }, 'DRAFT', undefined, db)
  const before = await listBanners(db)
  await saveBanner({ ...bannerFields(legacy), title: 'Legado editado' }, 'PUBLISHED', legacy, db)
  await expect(reorderBanners([...before].reverse(), db)).rejects.toThrow(/outra sessão/)
  const scheduled = (await getBanner(id, db))!
  expect(scheduled.startsAt?.toDate().toISOString()).toBe('2026-12-21T12:00:00.000Z')
  await saveBanner({ ...bannerFields(scheduled), startsAt: '', endsAt: '', destination: '' }, 'PUBLISHED', scheduled, db)
  expect(await getBanner(id, db)).not.toHaveProperty('startsAt')
  expect(await getBanner(id, db)).not.toHaveProperty('endsAt')
  expect(await getBanner(id, db)).not.toHaveProperty('destination')
})

it('filtra as janelas públicas pelo instante e respeita a seção desativada', async () => {
  const start = Timestamp.fromDate(new Date('2026-12-21T12:00:00Z'))
  const end = Timestamp.fromDate(new Date('2026-12-21T13:00:00Z'))
  await suite.seed({
    'banners/intervalo': storedContent({ title: 'Intervalo fictício', startsAt: start, endsAt: end, order: 0 }),
    'banners/rascunho': storedContent({ title: 'Não publicado', status: 'DRAFT' }),
  })
  const visitor = visitorDb()
  const published = await listPublishedBanners(visitor)
  expect(visibleBanners(published, start.toMillis() - 1)).toHaveLength(0)
  expect(visibleBanners(published, start.toMillis())).toHaveLength(1)
  expect(visibleBanners(published, end.toMillis())).toHaveLength(0)
  await suite.seed({ 'settings/public': { catalogEnabled: false, sections: { banners: false } } })
  await expect(listPublishedBanners(visitor)).rejects.toThrow()
})

it('rejeita gravações diretas de destinos indevidos, aparência inválida e intervalos incompletos', async () => {
  await suite.seedAdmin()
  const db = adminDb()
  const ref = doc(db, 'banners', 'validacao')
  for (const destination of ['http://example.test', '//example.test', 'javascript:alert(1)', '/admin', '/servicos/../admin',
    'https://usuario@example.test', 'https://example.test:99999']) {
    await assertFails(setDoc(ref, newContent({ title: 'Fictício', destination })))
  }
  await assertFails(setDoc(ref, newContent({ title: 'Fictício', overlay: 101 })))
  await assertFails(setDoc(ref, newContent({ title: 'Fictício', alignment: 'top' })))
  await assertFails(setDoc(ref, newContent({ title: 'Fictício', background: 'rgb(0,0,0)' })))
  await assertFails(setDoc(ref, newContent({ title: 'Fictício', startsAt: Timestamp.now() })))
  await assertSucceeds(setDoc(ref, newContent({ title: 'Fictício', destination: 'https://example.test/campanha', alignment: 'center', overlay: 65 })))
  await assertFails(updateDoc(ref, { destination: '/admin/login', updatedAt: serverTimestamp() }))
})

it('persiste o fundo do modelo e restaura o padrão compatível ao escolher o fundo clássico', async () => {
  await suite.seedAdmin()
  const db = adminDb()
  const id = await saveBanner({ ...fields, background: 'promotion' }, 'DRAFT', undefined, db)
  const banner = (await getBanner(id, db))!
  expect(banner.background).toBe('promotion')
  await saveBanner({ ...bannerFields(banner), background: 'classic' }, 'DRAFT', banner, db)
  const restored = (await getBanner(id, db))!
  expect(restored.background).toBeUndefined()
  expect(bannerFields(restored).background).toBe('classic')
})

it('permite arquivar um banner legado cujo destino anterior deixou de ser aceito', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'banners/legado': storedContent({ title: 'Banner legado', destination: '/rota-antiga' }) })
  const db = adminDb()
  const legacy = (await getBanner('legado', db))!
  await archiveBanner(legacy, db)
  expect(await getBanner(legacy.id, db)).toMatchObject({ status: 'ARCHIVED', active: false, destination: '/rota-antiga' })
})
