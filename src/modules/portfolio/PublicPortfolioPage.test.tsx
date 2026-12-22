import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { publicNavigation } from '@/modules/institutional/public-navigation'
import type { PublicLayoutContext } from '@/modules/institutional/public-navigation'
import { PublicPortfolioPage } from './PublicPortfolioPage'
import type { PortfolioCursor, PublicPortfolioPageResult, PublicPortfolioWork } from './public-portfolio-store'
import type { SlideImage } from 'yet-another-react-lightbox'

const listPublishedPortfolio = vi.hoisted(() => vi.fn())
const getPublishedPortfolioWork = vi.hoisted(() => vi.fn())
vi.mock('./public-portfolio-store', () => ({ PORTFOLIO_PAGE_SIZE: 6, listPublishedPortfolio, getPublishedPortfolioWork }))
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

function renderPage(overrides: Partial<PublicLayoutContext> = {}, path = '/portfolio') {
  const state = { kind: 'ready', settings: null } as const
  const context: PublicLayoutContext = { state, links: publicNavigation(state),
    services: { kind: 'ready', entries: services }, menus: { services: { kind: 'idle' }, products: { kind: 'idle' } },
    contact: { whatsapp: { label: '(11) 91234-5678', message: 'Fixture', href: 'https://wa.me/5511912345678' } },
    setQuoteEntry: vi.fn(), retry: vi.fn(), retryMenus: vi.fn(), ...overrides }
  render(<RouterProvider router={createMemoryRouter([{ element: <Outlet context={context} />, children: [
    { path: '/portfolio', element: <PublicPortfolioPage /> },
  ] }], { initialEntries: [path] })} />)
}

beforeEach(() => { listPublishedPortfolio.mockResolvedValue({ entries, hasMore: false }) })
afterEach(() => { cleanup(); listPublishedPortfolio.mockReset(); getPublishedPortfolioWork.mockReset(); vi.restoreAllMocks() })

it('compara, filtra com nova consulta e abre uma fotografia única com legenda, descrição e orçamento contextual', async () => {
  listPublishedPortfolio.mockImplementation(async ({ serviceId }) => ({ entries: serviceId ? entries.filter((work) => work.serviceId === serviceId) : entries, hasMore: false }))
  const user = userEvent.setup()
  renderPage()
  await screen.findByRole('heading', { name: 'Quadro elétrico' })
  const slider = screen.getByRole('slider', { name: 'Comparar antes e depois' })
  fireEvent.change(slider, { target: { value: '70' } })
  expect(slider.getAttribute('aria-valuetext')).toBe('70% antes, 30% depois')
  const filters = within(screen.getByRole('group', { name: 'Filtrar por serviço' }))
  await user.click(filters.getByRole('button', { name: 'Iluminação' }))
  await screen.findByRole('heading', { name: 'Iluminação da bancada' })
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
  expect(new URL(link.getAttribute('href')!).searchParams.get('text')).toContain('trabalho=unico')
  await user.click(dialog.getByRole('button', { name: 'Fechar galeria' }))
  await user.click(filters.getByRole('button', { name: 'Todos os trabalhos' }))
  await screen.findByRole('slider')
  expect(listPublishedPortfolio.mock.calls).toEqual([[{ serviceId: undefined }], [{ serviceId: 'luz' }], [{ serviceId: undefined }]])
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
  listPublishedPortfolio.mockResolvedValueOnce({ entries: [], hasMore: false })
  renderPage()
  expect(await screen.findByText('Nenhum trabalho disponível')).toBeTruthy()
  expect(screen.queryByRole('group', { name: 'Filtrar por serviço' })).toBeNull()
})

const pageEntries = Array.from({ length: 6 }, (_, index) => ({
  ...entries[0]!, id: 'trabalho-' + index, title: 'Trabalho ' + index,
}))
const cursor = { id: 'trabalho-5' } as PortfolioCursor
const finalWork = { ...entries[1]!, id: 'posterior', title: 'Trabalho posterior' }

it('carrega seis trabalhos, preserva o comparador, anuncia a espera, ignora duplicados e oculta o botão no final', async () => {
  let resolvePage!: (page: PublicPortfolioPageResult) => void
  listPublishedPortfolio.mockResolvedValueOnce({ entries: pageEntries, cursor, hasMore: true })
    .mockReturnValueOnce(new Promise<PublicPortfolioPageResult>((resolve) => { resolvePage = resolve }))
  const user = userEvent.setup()
  renderPage()
  await screen.findByRole('heading', { name: 'Trabalho 0' })
  expect(screen.getAllByRole('article')).toHaveLength(6)
  expect(listPublishedPortfolio).toHaveBeenCalledTimes(1)
  const slider = screen.getAllByRole('slider')[0]!
  fireEvent.change(slider, { target: { value: '75' } })
  await user.click(screen.getByRole('button', { name: 'Carregar mais trabalhos' }))
  expect(screen.getByRole('status', { name: 'Carregando mais trabalhos' })).toBeTruthy()
  expect(screen.getAllByRole('article')).toHaveLength(6)
  expect(listPublishedPortfolio).toHaveBeenLastCalledWith({ serviceId: undefined, cursor })
  await act(async () => { resolvePage({ entries: [pageEntries[5]!, finalWork], hasMore: false }) })
  expect(screen.getAllByRole('article')).toHaveLength(7)
  expect(screen.getAllByRole('slider')[0]).toBe(slider)
  expect(slider.getAttribute('aria-valuetext')).toBe('75% antes, 25% depois')
  expect(screen.queryByRole('button', { name: 'Carregar mais trabalhos' })).toBeNull()
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: finalWork.title })))
})

it('preserva os trabalhos após erro ao carregar mais, reinicia o cursor e ignora uma página de filtro anterior', async () => {
  let resolveOld!: (page: PublicPortfolioPageResult) => void
  listPublishedPortfolio.mockResolvedValueOnce({ entries: pageEntries, cursor, hasMore: true })
    .mockRejectedValueOnce(new Error('Falha de página'))
    .mockReturnValueOnce(new Promise<PublicPortfolioPageResult>((resolve) => { resolveOld = resolve }))
    .mockResolvedValueOnce({ entries: [entries[1]!], hasMore: false })
  const user = userEvent.setup()
  renderPage()
  await screen.findByRole('heading', { name: 'Trabalho 0' })
  await user.click(screen.getByRole('button', { name: 'Carregar mais trabalhos' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Não foi possível carregar mais trabalhos.')
  expect(screen.getAllByRole('article')).toHaveLength(6)
  await user.click(screen.getByRole('button', { name: 'Tentar carregar novamente' }))
  await user.click(within(screen.getByRole('group', { name: 'Filtrar por serviço' })).getByRole('button', { name: 'Iluminação' }))
  await screen.findByRole('heading', { name: entries[1]!.title })
  expect(listPublishedPortfolio).toHaveBeenLastCalledWith({ serviceId: 'luz' })
  await act(async () => { resolveOld({ entries: [finalWork], hasMore: false }) })
  expect(screen.queryByRole('heading', { name: finalWork.title })).toBeNull()
  expect(screen.getAllByRole('article')).toHaveLength(1)
})

it('compartilha um endereço individual e consulta apenas o trabalho referenciado ao abrir o link', async () => {
  const user = userEvent.setup()
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  renderPage()
  await user.click(await screen.findByRole('button', { name: 'Copiar link do trabalho: Quadro elétrico' }))
  expect(copy).toHaveBeenCalledWith(window.location.origin + '/portfolio?trabalho=par')
  cleanup()
  listPublishedPortfolio.mockClear()
  getPublishedPortfolioWork.mockResolvedValueOnce(finalWork)
  renderPage({}, '/portfolio?trabalho=posterior')
  expect(await screen.findByRole('heading', { name: finalWork.title })).toBeTruthy()
  expect(getPublishedPortfolioWork).toHaveBeenCalledWith('posterior')
  expect(listPublishedPortfolio).not.toHaveBeenCalled()
  expect(screen.getByRole('link', { name: 'Ver todos os trabalhos' }).getAttribute('href')).toBe('/portfolio')
})

it('compartilha o trabalho selecionado usando Web Share quando disponível', async () => {
  const originalShare = Object.getOwnPropertyDescriptor(navigator, 'share')
  const originalCanShare = Object.getOwnPropertyDescriptor(navigator, 'canShare')
  const share = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'share', { configurable: true, value: share })
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
  try {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Compartilhar trabalho: Iluminação da bancada' }))
    expect(share).toHaveBeenCalledWith({ title: 'Iluminação da bancada | JDF', url: window.location.origin + '/portfolio?trabalho=unico' })
  } finally {
    if (originalShare) Object.defineProperty(navigator, 'share', originalShare)
    else Reflect.deleteProperty(navigator, 'share')
    if (originalCanShare) Object.defineProperty(navigator, 'canShare', originalCanShare)
    else Reflect.deleteProperty(navigator, 'canShare')
  }
})

it('usa a mesma indisponibilidade para um trabalho compartilhado privado, revogado ou inexistente', async () => {
  getPublishedPortfolioWork.mockResolvedValueOnce(null)
  renderPage({}, '/portfolio?trabalho=privado')
  expect(await screen.findByText('Trabalho indisponível')).toBeTruthy()
  expect(listPublishedPortfolio).not.toHaveBeenCalled()
})
