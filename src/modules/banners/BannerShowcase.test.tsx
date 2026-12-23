import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Timestamp } from 'firebase/firestore'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { BannerShowcase } from './BannerShowcase'
import { BannerVisual } from './BannerVisual'
import { bannerContent } from './banner-model'
import type { Banner } from './banner-model'

const embla = vi.hoisted(() => {
  let index = 0
  const listeners = new Set<() => void>()
  const api = {
    selectedScrollSnap: () => index,
    on(_event: string, listener: () => void) { listeners.add(listener); return api },
    off(_event: string, listener: () => void) { listeners.delete(listener); return api },
    scrollTo(next: number) { index = next; listeners.forEach((listener) => listener()) },
  }
  return { api, reset: () => { index = 0; listeners.clear() } }
})
vi.mock('embla-carousel-react', () => ({ default: () => [undefined, embla.api] }))

afterEach(() => { cleanup(); embla.reset(); vi.useRealTimers(); vi.restoreAllMocks() })

it('oferece acesso à edição de textos somente no canvas interativo', () => {
  const edit = vi.fn()
  const banner = bannerContent({ title: 'Título fictício', destination: '/servicos' })
  const view = render(<BannerVisual banner={banner} preview onEditText={edit} />, { wrapper: MemoryRouter })
  fireEvent.click(screen.getByRole('button', { name: 'Editar título na prévia' }))
  fireEvent.click(screen.getByRole('button', { name: 'Editar subtítulo na prévia' }))
  fireEvent.click(screen.getByRole('button', { name: 'Editar texto do botão na prévia' }))
  expect(edit.mock.calls).toEqual([['title'], ['subtitle'], ['buttonLabel']])
  view.rerender(<BannerVisual banner={banner} preview />)
  expect(screen.queryByRole('button')).toBeNull()
  view.rerender(<BannerVisual banner={banner} />)
  expect(screen.getByRole('link', { name: 'Saiba mais' }).getAttribute('href')).toBe('/servicos')
})

it('apresenta os banners disponíveis na ordem, troca no limite e usa o padrão apenas com a seção ativa', () => {
  vi.useFakeTimers()
  const now = new Date('2026-12-21T12:00:00Z')
  vi.setSystemTime(now)
  const timestamp = Timestamp.fromDate(now)
  const banner: Banner = { id: 'a', title: 'Primeiro fictício', status: 'PUBLISHED', active: true, createdAt: timestamp, updatedAt: timestamp,
    startsAt: timestamp, endsAt: Timestamp.fromMillis(now.getTime() + 1000), order: 0, destination: '/servicos' }
  const second: Banner = { ...banner, id: 'b', order: 1, title: 'Segundo fictício', destination: 'javascript:alert(1)' }
  const banners = [second, { ...banner, id: 'draft', title: 'Rascunho invisível', status: 'DRAFT' } as Banner, banner]
  const view = render(<BannerShowcase enabled banners={banners} />, { wrapper: MemoryRouter })
  expect(screen.getByRole('heading', { name: banner.title })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Saiba mais' }).getAttribute('href')).toBe('/servicos')
  fireEvent.click(screen.getByRole('button', { name: 'Próximo banner' }))
  expect(screen.getByRole('heading', { name: second.title })).toBeTruthy()
  expect(screen.queryByRole('link')).toBeNull()
  act(() => vi.advanceTimersByTime(1000))
  expect(screen.getByRole('heading', { name: 'Materiais e serviços elétricos' })).toBeTruthy()
  view.rerender(<BannerShowcase enabled={false} banners={banners} />)
  expect(screen.queryByRole('region', { name: 'Banners da página inicial' })).toBeNull()
})

it('avança automaticamente, pausa, retoma e permite navegar por teclado', () => {
  vi.useFakeTimers()
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  const timestamp = Timestamp.now()
  const banners: Banner[] = ['Primeiro', 'Segundo', 'Terceiro'].map((title, index) => ({
    id: String(index), title, status: 'PUBLISHED', active: true, order: index, createdAt: timestamp, updatedAt: timestamp,
  }))
  render(<BannerShowcase enabled banners={banners} />, { wrapper: MemoryRouter })
  expect(screen.getByRole('heading', { name: 'Primeiro' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Mostrar banner 1: Primeiro' }).getAttribute('data-progress')).toBe('running')
  act(() => vi.advanceTimersByTime(6500))
  expect(screen.getByRole('heading', { name: 'Segundo' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Mostrar banner 2: Segundo' }).getAttribute('data-progress')).toBe('running')
  fireEvent.click(screen.getByRole('button', { name: 'Pausar banners' }))
  expect(screen.getByRole('button', { name: 'Mostrar banner 2: Segundo' }).hasAttribute('data-progress')).toBe(false)
  act(() => vi.advanceTimersByTime(6500))
  expect(screen.getByRole('heading', { name: 'Segundo' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Reproduzir banners' }))
  act(() => vi.advanceTimersByTime(6500))
  expect(screen.getByRole('heading', { name: 'Terceiro' })).toBeTruthy()
  fireEvent.keyDown(screen.getByRole('button', { name: 'Próximo banner' }), { key: 'ArrowRight' })
  expect(screen.getByRole('heading', { name: 'Primeiro' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Reproduzir banners' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Mostrar banner 1: Primeiro' }).getAttribute('aria-current')).toBe('true')
})
