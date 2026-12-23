import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { Timestamp } from 'firebase/firestore'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { HomePage } from './HomePage'
import { publicContact, publicNavigation } from './public-navigation'
import type { PublicLayoutContext } from './public-navigation'
import type { PublicService } from '@/modules/services/public-service-model'
import type { PublicPortfolioWork } from '@/modules/portfolio/public-portfolio-store'
import type { Banner } from '@/modules/banners/banner-model'

const listPublishedBanners = vi.hoisted(() => vi.fn())
const listRecentPortfolio = vi.hoisted(() => vi.fn())
vi.mock('@/modules/banners/banner-store', () => ({ listPublishedBanners }))
vi.mock('@/modules/portfolio/public-portfolio-store', () => ({ listRecentPortfolio }))
vi.mock('embla-carousel-react', () => ({ default: () => [undefined, undefined] }))

const settings = {
  name: 'JDF Fictícia', catalogEnabled: false, whatsapp: '(11) 91234-5678',
  sections: { banners: true, services: true, portfolio: true, contact: true },
}
const image = { id: 'foto', url: 'https://example.test/foto.webp', alt: 'Instalação fictícia', width: 800, height: 600 }
const service: PublicService = { id: 'service-1', name: 'Instalações fictícias', slug: 'instalacoes', summary: 'Descrição do serviço.', description: '', images: [image], featured: true }
const work: PublicPortfolioWork = {
  id: 'work-1', title: 'Quadro fictício', serviceId: service.id, description: 'Descrição do trabalho', updatedAt: 0,
  photos: [
    { slot: 'beforeImage', image: { ...image, url: 'https://example.test/antes.webp', alt: 'Antes fictício' }, label: 'Antes', caption: 'Legenda anterior' },
    { slot: 'afterImage', image, label: 'Depois', caption: 'Legenda posterior' },
  ],
}
function banner(overrides: Partial<Banner> = {}): Banner {
  const timestamp = Timestamp.now()
  const { startsAt, endsAt, ...fields } = overrides
  const base = { id: 'banner-1', title: 'Campanha fictícia', createdAt: timestamp, updatedAt: timestamp, status: 'PUBLISHED' as const, active: true, ...fields }
  return startsAt && endsAt ? { ...base, startsAt, endsAt } : base
}

function setup(overrides: Partial<PublicLayoutContext> = {}) {
  const state = overrides.state ?? { kind: 'ready', settings } as const
  const context: PublicLayoutContext = {
    state, links: publicNavigation(state), contact: publicContact(state),
    services: { kind: 'ready', entries: [service] }, menus: { products: { kind: 'idle' }, services: { kind: 'idle' } },
    retry: vi.fn(), retryMenus: vi.fn(), setQuoteEntry: vi.fn(), ...overrides,
  }
  render(<RouterProvider router={createMemoryRouter([{ element: <Outlet context={context} />, children: [
    { path: '/', element: <HomePage /> },
  ] }])} />)
}

beforeEach(() => { listPublishedBanners.mockResolvedValue([banner()]); listRecentPortfolio.mockResolvedValue([work]) })
afterEach(() => { cleanup(); listPublishedBanners.mockReset(); listRecentPortfolio.mockReset() })

it('compõe a vitrine publicada, reaproveita os serviços, apresenta o comparador e orçamento sem catálogo', async () => {
  listPublishedBanners.mockResolvedValue([banner({ destination: '/produtos', buttonLabel: 'Ver produtos' })])
  setup()
  expect(await screen.findByRole('heading', { name: 'Campanha fictícia' })).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'Ver produtos' })).toBeNull()
  const services = within(await screen.findByRole('region', { name: 'Serviços em destaque' }))
  expect(services.getByRole('link', { name: service.name }).getAttribute('href')).toBe('/servicos/instalacoes')
  expect(services.getByRole('link', { name: 'Ver todos os serviços' }).getAttribute('href')).toBe('/servicos')
  const portfolio = within(await screen.findByRole('region', { name: 'Trabalhos recentes' }))
  expect(portfolio.getByRole('slider', { name: 'Comparar antes e depois' })).toBeTruthy()
  expect(portfolio.getByRole('link', { name: work.title }).getAttribute('href')).toBe('/portfolio?trabalho=work-1')
  expect(portfolio.getByRole('link', { name: 'Ver portfólio completo' }).getAttribute('href')).toBe('/portfolio')
  const quote = within(screen.getByRole('region', { name: 'Vamos conversar sobre seu projeto?' })).getByRole('link', { name: 'Pedir orçamento' })
  expect(new URL(quote.getAttribute('href')!).searchParams.get('text')).toContain('Gostaria de')
  expect(screen.getByRole('region', { name: 'Atendimento e serviços da JDF' })).toBeTruthy()
  expect(listPublishedBanners).toHaveBeenCalledTimes(1)
  expect(listRecentPortfolio).toHaveBeenCalledTimes(1)
})

it('usa o banner institucional quando houver somente campanhas expiradas, futuras ou privadas', async () => {
  const now = Date.now()
  listPublishedBanners.mockResolvedValue([
    banner({ id: 'expirado', title: 'Campanha expirada', startsAt: Timestamp.fromMillis(now - 2000), endsAt: Timestamp.fromMillis(now - 1000) }),
    banner({ id: 'futuro', title: 'Campanha futura', startsAt: Timestamp.fromMillis(now + 100_000), endsAt: Timestamp.fromMillis(now + 200_000) }),
    banner({ id: 'privado', title: 'Campanha privada', status: 'DRAFT' }),
  ])
  listRecentPortfolio.mockResolvedValue([])
  setup({ services: { kind: 'ready', entries: [] } })
  expect(await screen.findByRole('heading', { name: 'Materiais e serviços elétricos' })).toBeTruthy()
  expect(screen.queryByText('Campanha expirada')).toBeNull()
  expect(screen.queryByText('Campanha futura')).toBeNull()
  expect(screen.queryByText('Campanha privada')).toBeNull()
  await waitFor(() => expect(listRecentPortfolio).toHaveBeenCalledTimes(1))
  await waitFor(() => expect(screen.queryByRole('status', { name: 'Carregando trabalhos recentes' })).toBeNull())
  expect(screen.queryByRole('region', { name: 'Trabalhos recentes' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Serviços em destaque' })).toBeNull()
})

it('oculta os blocos e as consultas desativados e mantém uma apresentação institucional sem dados', async () => {
  setup({ state: { kind: 'ready', settings: { catalogEnabled: false, sections: { banners: false, services: false, portfolio: false, contact: false } } } })
  expect(screen.getByRole('heading', { name: 'Materiais e serviços elétricos' })).toBeTruthy()
  expect(screen.queryByRole('region', { name: 'Banners da página inicial' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Vamos conversar sobre seu projeto?' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Atendimento e serviços da JDF' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Serviços em destaque' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Trabalhos recentes' })).toBeNull()
  expect(listPublishedBanners).not.toHaveBeenCalled()
  expect(listRecentPortfolio).not.toHaveBeenCalled()
})

it('mantém somente a apresentação institucional quando não houver configuração ou conteúdo publicado', async () => {
  listPublishedBanners.mockResolvedValue([])
  listRecentPortfolio.mockResolvedValue([])
  setup({ state: { kind: 'ready', settings: null }, services: { kind: 'ready', entries: [] } })
  expect(await screen.findByRole('heading', { name: 'Materiais e serviços elétricos', level: 2 })).toBeTruthy()
  await waitFor(() => expect(listRecentPortfolio).toHaveBeenCalledTimes(1))
  await waitFor(() => expect(screen.queryByRole('status', { name: 'Carregando trabalhos recentes' })).toBeNull())
  expect(screen.queryByRole('region', { name: 'Atendimento e serviços da JDF' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Serviços em destaque' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Trabalhos recentes' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Vamos conversar sobre seu projeto?' })).toBeNull()
})

it('preserva as demais seções quando falham os banners ou o portfólio e permite recuperar a leitura', async () => {
  listPublishedBanners.mockRejectedValueOnce(new Error('Falha fictícia'))
  listRecentPortfolio.mockRejectedValueOnce(new Error('Falha fictícia'))
  const user = userEvent.setup()
  setup()
  expect(await screen.findByRole('heading', { name: 'Materiais e serviços elétricos' })).toBeTruthy()
  expect(await screen.findByText('Destaques temporariamente indisponíveis.')).toBeTruthy()
  expect(await screen.findByText('Trabalhos temporariamente indisponíveis.')).toBeTruthy()
  expect(await screen.findByRole('region', { name: 'Serviços em destaque' })).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Atualizar destaques' }))
  await user.click(screen.getByRole('button', { name: 'Atualizar trabalhos' }))
  expect(await screen.findByRole('heading', { name: 'Campanha fictícia' })).toBeTruthy()
  expect(await screen.findByRole('heading', { name: work.title })).toBeTruthy()
  expect(listRecentPortfolio).toHaveBeenCalledTimes(2)
  expect(listPublishedBanners).toHaveBeenCalledTimes(2)
})

it('apresenta os serviços publicados quando nenhum foi marcado como destaque', async () => {
  setup({ services: { kind: 'ready', entries: [{ ...service, featured: false }] } })
  const section = within(await screen.findByRole('region', { name: 'Nossos serviços' }))
  expect(section.getByRole('link', { name: service.name })).toBeTruthy()
})
