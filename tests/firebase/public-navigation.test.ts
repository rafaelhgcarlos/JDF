import { assertFails } from '@firebase/rules-unit-testing'
import { collection as collectionRef } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { findMenuEntry, listMenuEntries, listPublishedServices } from '@/modules/institutional/public-menu-store'
import { rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()

it.each([['products', 'categories'], ['services', 'services']] as const)('exibe opções públicas de %s, inclusive registros antigos', async (kind, collection) => {
  await suite.seed({
    'settings/public': { catalogEnabled: true, sections: { services: true } },
    [`${collection}/a`]: storedContent({ name: 'Iluminação', slug: 'iluminacao' }),
    [`${collection}/b`]: storedContent({ name: 'Instalações', slug: 'instalacoes', order: 2 }),
    [`${collection}/draft`]: storedContent({ name: 'Rascunho', slug: 'rascunho', status: 'DRAFT' }),
    [`${collection}/inactive`]: storedContent({ name: 'Inativo', slug: 'inativo', active: false }),
  })
  const visitor = collectionRef(suite.visitor(), collection).firestore
  expect((await listMenuEntries(kind, visitor)).map(({ slug }) => slug)).toEqual(['iluminacao', 'instalacoes'])
  expect(await findMenuEntry(kind, 'iluminacao', visitor)).toMatchObject({ label: 'Iluminação', slug: 'iluminacao' })
  expect(await findMenuEntry(kind, 'rascunho', visitor)).toBeNull()
  expect(await findMenuEntry(kind, 'inativo', visitor)).toBeNull()
  await suite.seed({ 'settings/public': { catalogEnabled: false, sections: { services: false } } })
  await assertFails(listMenuEntries(kind, visitor))
  await assertFails(findMenuEntry(kind, 'iluminacao', visitor))
})

it('mantém a ordem de categorias entre páginas de consulta', async () => {
  await suite.seed({
    'settings/public': { catalogEnabled: true },
    ...Object.fromEntries(Array.from({ length: 51 }, (_, index) => [
      'categories/categoria-' + String(index).padStart(2, '0'),
      storedContent({ name: 'Categoria fictícia ' + index, slug: 'categoria-' + index, order: 50 - index }),
    ])),
  })
  const entries = await listMenuEntries('products', collectionRef(suite.visitor(), 'categories').firestore)
  expect(entries).toHaveLength(51)
  expect(entries[0]?.slug).toBe('categoria-50')
  expect(entries.at(-1)?.slug).toBe('categoria-0')
})

it('reúne detalhes e fotos somente de serviços públicos, inclusive entre páginas de consulta', async () => {
  const image = { url: 'https://example.test/foto.webp', id: 'foto-ficticia', width: 800, height: 600, alt: 'Instalação fictícia' }
  await suite.seed({
    'settings/public': { catalogEnabled: false, sections: { services: true } },
    ...Object.fromEntries(Array.from({ length: 51 }, (_, index) => [
      'services/servico-' + String(index).padStart(2, '0'), storedContent({ name: 'Serviço fictício ' + index, slug: 'servico-' + index,
        summary: 'Resumo fictício', description: '## Descrição\n\n**Detalhe**', images: [image], featured: index === 50 }),
    ])),
    'services/rascunho': storedContent({ name: 'Privado', slug: 'rascunho', status: 'DRAFT' }),
    'services/arquivado': storedContent({ name: 'Arquivado', slug: 'arquivado', status: 'ARCHIVED' }),
    'services/inativo': storedContent({ name: 'Inativo', slug: 'inativo', active: false }),
    'services/legado': storedContent({ name: 'Legado', slug: 'legado' }),
  })
  const visitor = collectionRef(suite.visitor(), 'services').firestore
  const services = await listPublishedServices(visitor)
  expect(services).toHaveLength(52)
  expect(services.find(({ slug }) => slug === 'servico-50')).toMatchObject({ name: 'Serviço fictício 50', featured: true,
    description: '## Descrição\n\n**Detalhe**', images: [image] })
  expect(services.find(({ slug }) => slug === 'legado')).toMatchObject({ images: [], summary: '', description: '', featured: false })
  expect(services.some(({ slug }) => ['rascunho', 'inativo', 'arquivado', 'inexistente'].includes(slug))).toBe(false)
  await suite.seed({ 'settings/public': { catalogEnabled: false, sections: { services: false } } })
  await assertFails(listPublishedServices(visitor))
})
