import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { FeaturedServicesCarousel } from './FeaturedServicesCarousel'
import type { PublicService } from './public-service-model'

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
afterEach(() => { cleanup(); embla.reset() })

const services: PublicService[] = ['Instalações', 'Manutenção', 'Iluminação'].map((name, index) => ({
  id: String(index), slug: `servico-${index}`, name, summary: 'Resumo fictício', description: '', images: [], featured: true,
}))

it('sincroniza navegação, indicadores, acessibilidade e orçamento com o destaque ativo', async () => {
  const user = userEvent.setup()
  const { container } = render(<MemoryRouter><FeaturedServicesCarousel services={services} number="(11) 91234-5678" /></MemoryRouter>)
  const carousel = within(screen.getByRole('group', { name: 'Destaques de serviços' }))
  expect(carousel.getByRole('heading', { name: 'Instalações' })).toBeTruthy()
  expect(carousel.queryByRole('heading', { name: 'Manutenção' })).toBeNull()
  expect(container.querySelectorAll('.service-feature-slide[inert]')).toHaveLength(2)
  expect(carousel.getByRole('button', { name: 'Destaque anterior' }).getAttribute('aria-disabled')).toBe('true')
  await user.click(carousel.getByRole('button', { name: 'Próximo destaque' }))
  expect(carousel.getByRole('heading', { name: 'Manutenção' })).toBeTruthy()
  expect(carousel.getByRole('link', { name: 'Ver detalhes de Manutenção' }).getAttribute('href')).toBe('/servicos/servico-1')
  const quote = new URL(carousel.getByRole('link', { name: 'Solicitar orçamento' }).getAttribute('href')!)
  expect(quote.searchParams.get('text')).toContain('Manutenção')
  expect(quote.searchParams.get('text')).toContain('/servicos/servico-1')
  expect(carousel.getByRole('button', { name: 'Mostrar destaque 2: Manutenção' }).getAttribute('aria-current')).toBe('true')
  await user.click(carousel.getByRole('button', { name: 'Mostrar destaque 3: Iluminação' }))
  expect(carousel.getByRole('heading', { name: 'Iluminação' })).toBeTruthy()
  expect(carousel.getByRole('button', { name: 'Próximo destaque' }).getAttribute('aria-disabled')).toBe('true')
  await user.keyboard('{ArrowLeft}')
  expect(carousel.getByRole('heading', { name: 'Manutenção' })).toBeTruthy()
})
