import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, getDocs, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { portfolioFields } from '@/modules/portfolio/portfolio-model'
import { archivePortfolioWork, getPortfolioWork, listPortfolio, savePortfolioWork } from '@/modules/portfolio/portfolio-store'
import { getPublishedPortfolioWork, listPublishedPortfolio, listRecentPortfolio } from '@/modules/portfolio/public-portfolio-store'
import type { PortfolioCursor } from '@/modules/portfolio/public-portfolio-store'
import { contents, newContent, publishedQuery, rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()
const database = () => collection(suite.admin(), 'portfolio').firestore
const before = { url: 'https://example.test/antes.webp', id: 'antes', width: 800, height: 600, alt: 'Antes da melhoria' }
const after = { ...before, id: 'depois', url: 'https://example.test/depois.webp', alt: 'Depois da melhoria' }
const base = { ...portfolioFields(), title: 'Trabalho fictício', serviceId: 'servico-ficticio', description: 'Descrição fictícia' }

async function seedRelated() {
  await suite.seedAdmin()
  await suite.seed({ 'services/servico-ficticio': storedContent(contents.services) })
}

it('salva rascunho incompleto, publica foto única, edita legenda e arquiva sem exposição do rascunho', async () => {
  await seedRelated()
  const db = database()
  const visitor = suite.visitor()
  const id = await savePortfolioWork(base, 'DRAFT', undefined, db)
  const ref = doc(visitor, 'portfolio', id)
  await assertFails(getDocFromServer(ref))
  const draft = (await getPortfolioWork(id, db))!
  await expect(savePortfolioWork({ ...base, authorized: true }, 'PUBLISHED', draft, db)).rejects.toThrow(/foto/)
  await savePortfolioWork({ ...base, image: after, imageCaption: 'Resultado fictício', authorized: true }, 'PUBLISHED', draft, db)
  expect((await assertSucceeds(getDocFromServer(ref))).data()?.imageCaption).toBe('Resultado fictício')
  const published = (await getPortfolioWork(id, db))!
  await savePortfolioWork({ ...portfolioFields(published), imageCaption: 'Legenda atualizada' }, 'PUBLISHED', published, db)
  const updated = (await getPortfolioWork(id, db))!
  expect(updated.imageCaption).toBe('Legenda atualizada')
  expect(updated.image).toEqual(after)
  await archivePortfolioWork(updated, db)
  await assertFails(getDocFromServer(ref))
  expect((await getPortfolioWork(id, db))?.status).toBe('ARCHIVED')
  expect((await listPortfolio(db)).map((work) => work.id)).toEqual([id])
})

it('persiste par completo e elimina fotos fora do formato ao trocar para imagem única', async () => {
  await seedRelated()
  const db = database()
  const id = await savePortfolioWork({ ...base, layout: 'comparison', beforeImage: before, afterImage: after,
    beforeCaption: 'Antes fictício', afterCaption: 'Depois fictício', authorized: true }, 'PUBLISHED', undefined, db)
  const pair = (await getPortfolioWork(id, db))!
  expect(pair).toMatchObject({ layout: 'comparison', beforeImage: before, afterImage: after, beforeCaption: 'Antes fictício', afterCaption: 'Depois fictício' })
  await savePortfolioWork({ ...portfolioFields(pair), layout: 'single', image: after, authorized: true }, 'PUBLISHED', pair, db)
  const single = (await getPortfolioWork(id, db))!
  expect(single.image).toEqual(after)
  expect(single).not.toHaveProperty('beforeImage')
  expect(single).not.toHaveProperty('beforeCaption')
  expect(single).not.toHaveProperty('afterImage')
  expect(single).not.toHaveProperty('afterCaption')
  await expect(archivePortfolioWork(pair, db)).rejects.toThrow(/outra sessão/)
})

it('rejeita publicação direta sem autorização, serviço existente, fotos completas ou alt descritivo', async () => {
  await seedRelated()
  const db = database()
  const ref = doc(db, 'portfolio', 'validacao')
  const publication = { title: 'Fictício', serviceId: 'servico-ficticio', layout: 'single', authorized: true, image: after, status: 'PUBLISHED', active: true }
  for (const invalid of [
    { authorized: false }, { serviceId: 'inexistente' }, { image: null }, { image: { ...after, alt: '   ' } },
    { layout: 'comparison', beforeImage: before }, { imageCaption: 'a'.repeat(501) }, { privateConsentProof: 'fictício' },
  ]) {
    await assertFails(setDoc(ref, newContent({ ...publication, ...invalid })))
  }
  await assertSucceeds(setDoc(ref, newContent(publication)))
  await assertFails(updateDoc(ref, { layout: 'comparison', updatedAt: serverTimestamp() }))
  await assertFails(setDoc(doc(suite.user(), 'portfolio', 'sem-permissao'), newContent(publication)))
})

it('mantém a publicação pública condicionada à autorização, à seção e ao status e permite revogar consentimento', async () => {
  await seedRelated()
  const db = database()
  const id = await savePortfolioWork({ ...base, image: after, authorized: true }, 'PUBLISHED', undefined, db)
  const visitor = suite.visitor()
  const publicQuery = publishedQuery(visitor, 'portfolio', where('authorized', '==', true))
  expect((await assertSucceeds(getDocs(publicQuery))).size).toBe(1)
  await assertFails(getDocs(publishedQuery(visitor, 'portfolio')))
  await assertSucceeds(updateDoc(doc(db, 'portfolio', id), { authorized: false, updatedAt: serverTimestamp() }))
  expect((await assertSucceeds(getDocs(publicQuery))).empty).toBe(true)
  await assertFails(getDocFromServer(doc(visitor, 'portfolio', id)))
  const revoked = (await getPortfolioWork(id, db))!
  await savePortfolioWork({ ...portfolioFields(revoked), authorized: true }, 'PUBLISHED', revoked, db)
  await suite.seed({ 'settings/public': { catalogEnabled: false, sections: { portfolio: false } } })
  await assertFails(getDocs(publicQuery))
  await assertFails(getDocFromServer(doc(visitor, 'portfolio', id)))
  await assertSucceeds(getDocFromServer(doc(db, 'portfolio', id)))
})

it('permite arquivar documento antigo mesmo sem mídia ou vínculo', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'portfolio/legado': storedContent({ title: 'Legado', authorized: true }) })
  const db = database()
  const legacy = (await getPortfolioWork('legado', db))!
  await archivePortfolioWork(legacy, db)
  expect((await getPortfolioWork(legacy.id, db))?.status).toBe('ARCHIVED')
})

it('consulta o portfólio público em páginas, exclui conteúdo privado e respeita a revogação e a seção', async () => {
  await suite.seed({
    ...Object.fromEntries(Array.from({ length: 12 }, (_, index) => [
      'portfolio/publico-' + String(index).padStart(2, '0'),
      storedContent({ ...contents.portfolio, title: 'Trabalho fictício ' + index }),
    ])),
    'portfolio/par': storedContent({ title: 'Par fictício', authorized: true, layout: 'comparison', beforeImage: before, afterImage: after, beforeCaption: 'Antes fictício' }),
    'portfolio/legado': storedContent({ title: 'Legado', authorized: true }),
    'portfolio/rascunho': storedContent({ ...contents.portfolio, status: 'DRAFT' }),
    'portfolio/arquivado': storedContent({ ...contents.portfolio, status: 'ARCHIVED' }),
    'portfolio/inativo': storedContent({ ...contents.portfolio, active: false }),
    'portfolio/privado': storedContent({ ...contents.portfolio, authorized: false }),
    'portfolio/sem-autorizacao': storedContent({ title: 'Privado' }),
  })
  const visitor = collection(suite.visitor(), 'portfolio').firestore
  const first = await listPublishedPortfolio({}, visitor)
  expect(first.entries).toHaveLength(6)
  expect(first.hasMore).toBe(true)
  expect(await listRecentPortfolio(visitor)).toEqual(first.entries.slice(0, 3))
  const second = await listPublishedPortfolio({ cursor: first.cursor }, visitor)
  expect(second.entries).toHaveLength(6)
  expect(second.hasMore).toBe(true)
  const third = await listPublishedPortfolio({ cursor: second.cursor }, visitor)
  expect(third.entries).toHaveLength(2)
  expect(third.hasMore).toBe(false)
  const entries = [...first.entries, ...second.entries, ...third.entries]
  expect(new Set(entries.map(({ id }) => id)).size).toBe(14)
  expect(entries.map(({ id }) => id)).toEqual(entries.map(({ id }) => id).sort().reverse())
  expect(entries.find(({ id }) => id === 'par')?.photos).toMatchObject([{ slot: 'beforeImage', caption: 'Antes fictício' }, { slot: 'afterImage' }])
  expect(entries.find(({ id }) => id === 'legado')?.photos).toEqual([])
  expect(entries.find(({ id }) => id === 'publico-11')?.photos).toMatchObject([{ slot: 'image' }])
  expect(entries.some(({ id }) => ['privado', 'rascunho', 'arquivado', 'inativo', 'sem-autorizacao'].includes(id))).toBe(false)
  const firstFiltered = await listPublishedPortfolio({ serviceId: 'servico-ficticio' }, visitor)
  expect(firstFiltered.entries).toHaveLength(6)
  expect(firstFiltered.hasMore).toBe(true)
  const lastFiltered = await listPublishedPortfolio({ serviceId: 'servico-ficticio', cursor: firstFiltered.cursor }, visitor)
  expect(lastFiltered.entries).toHaveLength(6)
  expect(lastFiltered.hasMore).toBe(false)
  expect(lastFiltered.entries.every(({ serviceId }) => serviceId === 'servico-ficticio')).toBe(true)
  expect(await getPublishedPortfolioWork('publico-11', visitor)).toMatchObject({ id: 'publico-11' })
  expect(await getPublishedPortfolioWork('rascunho', visitor)).toBeNull()
  expect(await getPublishedPortfolioWork('nao-existe', visitor)).toBeNull()
  await suite.seed({ 'portfolio/par': storedContent({ title: 'Par fictício', authorized: false }) })
  expect(await getPublishedPortfolioWork('par', visitor)).toBeNull()
  let cursor: PortfolioCursor | undefined
  do {
    const page = await listPublishedPortfolio({ cursor }, visitor)
    expect(page.entries.some(({ id }) => id === 'par')).toBe(false)
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  await suite.seed({ 'settings/public': { catalogEnabled: false, sections: { portfolio: false } } })
  await expect(listPublishedPortfolio({}, visitor)).rejects.toMatchObject({ code: 'permission-denied' })
  await expect(listRecentPortfolio(visitor)).rejects.toMatchObject({ code: 'permission-denied' })
  expect(await getPublishedPortfolioWork('publico-11', visitor)).toBeNull()
})
