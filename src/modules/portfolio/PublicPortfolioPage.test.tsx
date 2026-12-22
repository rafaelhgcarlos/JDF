import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { publicNavigation } from '@/modules/institutional/public-navigation'
import type { PublicLayoutContext } from '@/modules/institutional/public-navigation'
import { PublicPortfolioPage } from './PublicPortfolioPage'
import type { PublicPortfolioWork } from './public-portfolio-store'
import type { SlideImage } from 'yet-another-react-lightbox'

const listPublishedPortfolio = vi.hoisted(() => vi.fn())
vi.mock('./public-portfolio-store', () => ({ listPublishedPortfolio }))
vi.mock('./PortfolioLightbox', () => ({
  PortfolioLightbox: ({ slides, index, onClose }: { slides: SlideImage[]; index: number; onClose: () => void }) =>
    <div role="dialog" aria-label="Galeria ampliada">
      <h2>{slides[index]?.title}</h2>{slides[index]?.description}
      <p>{slides.length} fotos</p>
      <button onClick={onClose}>Fechar galeria</button>
    </div>,
}))

const single = { id: 'foto', url: 'https://ik.imagekit.io/demo/foto.webp', width: 1600, height: 1200, alt: 'Instalação fictícia' }
const entries: PublicPortfolioWork[] = [
  { id: 'par', title: 'Quadro elétrico', description: 'Descrição do quadro.', serviceId: 'eletrica', updatedAt: 2, photos: [
    { image: { ...single, id: 'antes', alt: 'Quadro antes', url: 'https://example.test/antes.webp' }, caption: 'Legenda de antes', label: 'Antes', slot: 'beforeImage' },
    { image: { ...single, id: 'depois', alt: 'Quadro depois', url: 'https://example.test/depois.webp' }, caption: 'Legenda de depois', label: 'Depois', slot: 'afterImage' },
  ] },
  { id: 'unico', title: 'Iluminação da bancada', description: 'Descrição da iluminação.', serviceId: 'luz', updatedAt: 1,
    photos: [{ image: single, caption: 'Legenda da iluminação', label: 'Foto do trabalho', slot: 'image' }] },
]
const services = [ { id: 'eletrica', name: 'Instalações elétricas', slug: 'instalacoes' }, { id: 'luz', name: 'Iluminação', slug: 'iluminacao' } ]
  .map((service) => ({ ...service, description: '', summary: '', images: [], featured: false }))

function renderPage(overrides: Partial<PublicLayoutContext> = {}) {
  const state = { kind: 'ready', settings: null } as const
  const context: PublicLayoutContext = { state, links: publicNavigation(state),
    services: { kind: 'ready', entries: services }, menus: { services: { kind: 'idle' }, products: { kind: 'idle' } },
    contact: { whatsapp: { label: '(11) 91234-5678', message: 'Fixture', href: 'https://wa.me/5511912345678' } },
    setQuoteEntry: vi.fn(), retry: vi.fn(), retryMenus: vi.fn(), ...overrides }
  render(<RouterProvider router={createMemoryRouter([{ element: <Outlet context={context} />, children: [
    { path: '/portfolio', element: <PublicPortfolioPage /> },
  ] }], { initialEntries: ['/portfolio'] })} />)
}

beforeEach(() => { listPublishedPortfolio.mockResolvedValue(entries) })
afterEach(() => { cleanup(); listPublishedPortfolio.mockReset() })

it('compara, filtra e abre uma fotografia única com legenda, descrição e orçamento contextual sem novas leituras', async () => {
  const user = userEvent.setup()
  renderPage()
  await screen.findByRole('heading', { name: 'Quadro elétrico' })
  const slider = screen.getByRole('slider', { name: 'Comparar antes e depois' })
  fireEvent.change(slider, { target: { value: '70' } })
  expect(slider.getAttribute('aria-valuetext')).toBe('70% antes, 30% depois')
  const filters = within(screen.getByRole('group', { name: 'Filtrar por serviço' }))
  await user.click(filters.getByRole('button', { name: 'Iluminação' }))
  expect(screen.queryByRole('slider')).toBeNull()
  expect(filters.getByRole('button', { name: 'Iluminação' }).getAttribute('aria-pressed')).toBe('true')
  const open = screen.getByRole('button', { name: 'Ampliar fotografias de Iluminação da bancada' })
  open.focus()
  await user.keyboard('{Enter}')
  const dialog = within(await screen.findByRole('dialog', { name: 'Galeria ampliada' }))
  expect(dialog.getByText('Legenda da iluminação')).toBeTruthy()
  expect(dialog.getByText('Descrição da iluminação.')).toBeTruthy()
  expect(dialog.getByText('1 fotos')).toBeTruthy()
  const link = dialog.getByRole('link', { name: 'Quero um serviço semelhante' })
  expect(new URL(link.getAttribute('href')!).searchParams.get('text')).toContain('Iluminação da bancada')
  await user.click(dialog.getByRole('button', { name: 'Fechar galeria' }))
  await user.click(filters.getByRole('button', { name: 'Todos os trabalhos' }))
  expect(screen.getByRole('slider')).toBeTruthy()
  expect(listPublishedPortfolio).toHaveBeenCalledTimes(1)
})

it('recupera falha de leitura e apresenta fotografias indisponíveis sem remover o trabalho', async () => {
  listPublishedPortfolio.mockRejectedValueOnce(new Error('Falha fictícia'))
  const user = userEvent.setup()
  renderPage({ contact: {} })
  expect(await screen.findByRole('alert')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  const image = await screen.findByAltText(single.alt)
  fireEvent.error(image)
  expect(image.getAttribute('srcset')).toBeNull()
  fireEvent.error(image)
  expect(screen.getByText('Fotografia indisponível')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Iluminação da bancada' })).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'Quero um serviço semelhante' })).toBeNull()
})

it('não consulta seção desativada e lida com portfólio vazio', async () => {
  renderPage({ links: [] })
  expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeTruthy()
  expect(listPublishedPortfolio).not.toHaveBeenCalled()
  cleanup()
  listPublishedPortfolio.mockResolvedValueOnce([])
  renderPage()
  expect(await screen.findByText('Nenhum trabalho disponível')).toBeTruthy()
  expect(screen.queryByRole('group', { name: 'Filtrar por serviço' })).toBeNull()
})
