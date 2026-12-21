import { expect, it } from 'vitest'
import { bannerFields } from './banner-model'
import { bannerHistoryReducer, createBannerHistory } from './banner-history'
import { applyBannerTemplate, bannerTemplates } from './banner-templates'

it('agrupa a digitação, desfaz e refaz uma edição inteira e descarta o futuro após nova alteração', () => {
  let history = createBannerHistory(bannerFields())
  history = bannerHistoryReducer(history, { type: 'change', patch: { title: 'A' }, group: 'title' })
  history = bannerHistoryReducer(history, { type: 'change', patch: { title: 'ABC' }, group: 'title' })
  history = bannerHistoryReducer(history, { type: 'finish' })
  expect(history.past).toHaveLength(1)
  history = bannerHistoryReducer(history, { type: 'change', patch: { alignment: 'right' } })
  history = bannerHistoryReducer(history, { type: 'undo' })
  expect(history.current.alignment).toBe('left')
  history = bannerHistoryReducer(history, { type: 'undo' })
  expect(history.current.title).toBe('')
  history = bannerHistoryReducer(history, { type: 'redo' })
  expect(history.current.title).toBe('ABC')
  history = bannerHistoryReducer(history, { type: 'change', patch: { subtitle: 'Outra alteração' } })
  expect(history.future).toEqual([])
})

it('aplica e desfaz um modelo em uma única ação, preservando foto e período', () => {
  const initial = { ...bannerFields(), title: 'Original', startsAt: '2026-12-22T09:00', endsAt: '2026-12-23T18:00',
    image: { id: 'foto', url: 'https://example.test/foto.webp', width: 1000, height: 400, alt: 'Foto fictícia' } }
  const template = bannerTemplates(true).find(({ id }) => id === 'promotion')!
  const next = applyBannerTemplate(initial, template)
  expect(next).toMatchObject({ background: 'promotion', image: initial.image, startsAt: initial.startsAt, endsAt: initial.endsAt })
  const changed = bannerHistoryReducer(createBannerHistory(initial), { type: 'change', patch: next })
  const undone = bannerHistoryReducer(changed, { type: 'undo' })
  expect(undone.current).toEqual(initial)
  expect(bannerHistoryReducer(undone, { type: 'redo' }).current).toEqual(next)
})

it('oferece cinco modelos distintos e evita direcionar os modelos comerciais ao catálogo desativado', () => {
  const templates = bannerTemplates(false)
  expect(templates.map(({ label }) => label)).toEqual(['Institucional', 'Promoção', 'Serviços', 'Produtos', 'Personalizado'])
  expect(new Set(templates.map(({ content }) => content.background)).size).toBe(5)
  expect(templates.find(({ id }) => id === 'products')?.content.destination).toBe('/contato')
  expect(bannerTemplates(true).find(({ id }) => id === 'products')?.content.destination).toBe('/produtos')
})
