import { Timestamp } from 'firebase/firestore'
import { describe, expect, it } from 'vitest'
import { bannerDateInput, bannerFields, bannerState, parseBannerDate, safeBannerDestination, validateBanner, visibleBanners } from './banner-model'
import type { Banner } from './banner-model'

const start = Timestamp.fromDate(new Date('2026-12-21T12:00:00Z'))
const end = Timestamp.fromDate(new Date('2026-12-21T15:00:00Z'))
const banner: Banner = { id: 'ficticio', title: 'Banner fictício', startsAt: start, endsAt: end,
  status: 'PUBLISHED', active: true, createdAt: start, updatedAt: start, order: 1 }

describe('destinos do banner', () => {
  it.each(['/', '/servicos', '/servicos/eletrica-residencial', '/categorias/iluminacao', '/contato#localizacao',
    'https://example.test/campanha', 'https://example.test:8443/ofertas'])('aceita %s', (value) => {
    expect(safeBannerDestination(value)).toBe(value)
  })
  it.each(['//example.test', 'http://example.test', 'javascript:alert(1)', 'https://usuario:senha@example.test',
    'https://example.test\\@evil.test', 'https://example.test:99999', '/admin', '/servicos/../admin', '/%2f%2fevil.test', '/sobre/extra', 'https:///example.test'])(
    'rejeita %s', (value) => expect(safeBannerDestination(value)).toBeUndefined())
})

it('converte entradas civis de São Paulo em instantes independentes do fuso do aparelho', () => {
  expect(parseBannerDate('2026-12-21T09:00')?.toISOString()).toBe('2026-12-21T12:00:00.000Z')
  expect(bannerDateInput(start)).toBe('2026-12-21T09:00')
  expect(parseBannerDate('2026-02-30T10:00')).toBeNull()
  expect(parseBannerDate('2026-12-21T25:00')).toBeNull()
  expect(parseBannerDate('')).toBeNull()
})

it('inclui o limite inicial, exclui o limite final e preserva o estado editorial', () => {
  expect(bannerState(banner, start.toMillis() - 1)).toBe('scheduled')
  expect(bannerState(banner, start.toMillis())).toBe('published')
  expect(bannerState(banner, end.toMillis() - 1)).toBe('published')
  expect(bannerState(banner, end.toMillis())).toBe('expired')
  expect(bannerState({ ...banner, status: 'DRAFT' }, start.toMillis())).toBe('draft')
  expect(bannerState({ ...banner, status: 'ARCHIVED' }, start.toMillis())).toBe('archived')
  const second = { ...banner, id: 'segundo', order: 0 }
  expect(visibleBanners([banner, second], start.toMillis()).map(({ id }) => id)).toEqual(['segundo', 'ficticio'])
  expect(visibleBanners([banner, second], end.toMillis())).toEqual([])
})

it('mantém os padrões legados e valida campos e agendamento em par', () => {
  const fields = bannerFields({ id: 'legado', title: 'Legado', status: 'DRAFT', active: false, createdAt: start, updatedAt: start })
  expect(fields).toMatchObject({ buttonLabel: 'Saiba mais', alignment: 'left', overlay: 75, image: null })
  expect(validateBanner(fields)).toEqual({})
  expect(validateBanner({ ...fields, title: ' ', startsAt: '2026-12-21T09:00', destination: 'javascript:alert(1)' }))
    .toMatchObject({ title: expect.any(String), destination: expect.any(String), endsAt: expect.any(String) })
  expect(validateBanner({ ...fields, startsAt: '2026-12-21T09:00', endsAt: '2026-12-21T08:00' }).endsAt).toBeTruthy()
})
