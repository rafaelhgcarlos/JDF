import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Timestamp } from 'firebase/firestore'
import { afterEach, expect, it, vi } from 'vitest'
import { BannerShowcase } from './BannerShowcase'
import type { Banner } from './banner-model'

afterEach(() => { cleanup(); vi.useRealTimers() })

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
