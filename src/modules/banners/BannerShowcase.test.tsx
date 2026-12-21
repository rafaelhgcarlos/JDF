import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Timestamp } from 'firebase/firestore'
import { afterEach, expect, it, vi } from 'vitest'
import { BannerShowcase } from './BannerShowcase'
import { BannerVisual } from './BannerVisual'
import { bannerContent } from './banner-model'
import type { Banner } from './banner-model'

afterEach(() => { cleanup(); vi.useRealTimers() })

it('oferece acesso à edição de textos somente no canvas interativo', () => {
  const edit = vi.fn()
  const banner = bannerContent({ title: 'Título fictício', destination: '/servicos' })
  const view = render(<BannerVisual banner={banner} preview onEditText={edit} />)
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
  const view = render(<BannerShowcase enabled banners={banners} />)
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
