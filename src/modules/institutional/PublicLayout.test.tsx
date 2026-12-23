import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { appRoutes } from '@/app/App'
import type { PublicService } from '@/modules/services/public-service-model'
import { Timestamp } from 'firebase/firestore'
import { businessWeekday, days } from '@/modules/company-settings/business-hours'
import { emptyInstitutional } from './institutional-model'

const readSettings = vi.hoisted(() => vi.fn())
const readInstitutional = vi.hoisted(() => vi.fn())
vi.mock('./institutional-store', () => ({ readInstitutional }))
vi.mock('@/modules/company-settings/settings-store', () => ({ readSettings }))
vi.mock('@/modules/banners/PublicBanners', () => ({ PublicBanners: () => null }))
vi.mock('@/modules/portfolio/public-portfolio-store', () => ({
  PORTFOLIO_PAGE_SIZE: 6, listPublishedPortfolio: async () => ({ entries: [], hasMore: false }),
  listRecentPortfolio: async () => [],
  getPublishedPortfolioWork: async () => null,
}))
const listMenuEntries = vi.hoisted(() => vi.fn())
const findMenuEntry = vi.hoisted(() => vi.fn())
const listPublishedServices = vi.hoisted(() => vi.fn())
const listPublishedBanners = vi.hoisted(() => vi.fn())
vi.mock('@/modules/banners/banner-store', () => ({ listPublishedBanners }))
vi.mock('./public-menu-store', () => ({ listMenuEntries, findMenuEntry, listPublishedServices }))

const settings = {
  catalogEnabled: true, sections: { services: true, portfolio: false, contact: true },
  phone: '(11) 3456-7890', whatsapp: '(11) 91234-5678', address: 'Rua fictícia, 10', hours: 'Segunda-feira: 08:00 às 18:00',
  socialLinks: { instagram: 'https://example.test/perfil' }, description: 'Descrição fictícia da empresa.',
}

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => { listPublishedServices.mockResolvedValue([]); listPublishedBanners.mockResolvedValue([]); readInstitutional.mockResolvedValue(null) })
afterEach(() => { cleanup(); readSettings.mockReset(); readInstitutional.mockReset(); listMenuEntries.mockReset(); findMenuEntry.mockReset(); listPublishedServices.mockReset(); listPublishedBanners.mockReset(); vi.restoreAllMocks() })

const photos = [
  { id: 'foto-1', url: 'https://example.test/instalacao.webp', alt: 'Quadro elétrico fictício', width: 1200, height: 800 },
  { id: 'foto-2', url: 'https://example.test/manutencao.webp', alt: 'Detalhe da instalação fictícia', width: 900, height: 700 },
]
const service: PublicService = { id: 'service-1', name: 'Instalação elétrica & manutenção', slug: 'instalacao-eletrica', summary: 'Resumo fictício do serviço.',
  description: '## Etapas\n\n- Verificação\n- **Manutenção**', images: photos, featured: true }
const otherService: PublicService = { id: 'service-2', name: 'Iluminação', slug: 'iluminacao', summary: '', description: '', images: [], featured: false }

it('sincroniza a navegação, o rodapé e o menu móvel, incluindo foco e página atual', async () => {
  readSettings.mockResolvedValue(settings)
  listMenuEntries.mockResolvedValue([])
  const user = userEvent.setup()
  renderAt('/servicos')
  await screen.findByText('Nenhum serviço disponível')
  const header = within(screen.getByRole('navigation', { name: 'Navegação principal' }))
  const footer = within(screen.getByRole('navigation', { name: 'Navegação do rodapé' }))
  expect(header.getByRole('link', { name: 'Serviços' }).getAttribute('aria-current')).toBe('page')
  expect(footer.getByRole('link', { name: 'Produtos' }).getAttribute('href')).toBe('/produtos')
  expect(header.queryByRole('link', { name: 'Portfólio' })).toBeNull()
  expect(footer.queryByRole('link', { name: 'Portfólio' })).toBeNull()
  const quoteHref = screen.getByRole('link', { name: 'Pedir orçamento pelo WhatsApp' }).getAttribute('href')
  expect(quoteHref).toContain('https://wa.me/5511912345678?text=')
  const menu = screen.getByRole('button', { name: 'Abrir menu' })
  await user.click(menu)
  const drawer = screen.getByRole('dialog', { name: 'Menu de navegação' })
  const mobile = within(within(drawer).getByRole('navigation', { name: 'Navegação móvel' }))
  expect(within(drawer).getByRole('link', { name: 'Pedir orçamento pelo WhatsApp' }).getAttribute('href')).toBe(quoteHref)
  expect(mobile.getByRole('button', { name: 'Serviços' }).getAttribute('aria-current')).toBe('page')
  expect(mobile.queryByRole('link', { name: 'Portfólio' })).toBeNull()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(menu)
  await user.click(menu)
  await user.click(within(screen.getByRole('navigation', { name: 'Navegação móvel' })).getByRole('link', { name: 'Sobre a JDF' }))
  const title = await screen.findByRole('heading', { name: 'Sobre a JDF', level: 1 })
  await waitFor(() => expect(document.activeElement).toBe(title))
})

it('atualiza os links e o contato após nova leitura e protege a URL de uma seção desativada', async () => {
  readSettings.mockResolvedValue(settings)
  const user = userEvent.setup()
  renderAt('/contato')
  await screen.findByRole('heading', { name: 'Contato', level: 1 })
  await screen.findByRole('link', { name: 'Pedir orçamento pelo WhatsApp' })
  readSettings.mockResolvedValue({ ...settings, catalogEnabled: false, sections: { services: false, portfolio: true, contact: false } })
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  document.dispatchEvent(new Event('visibilitychange'))
  await screen.findByRole('heading', { name: 'Página não encontrada', level: 1 })
  const nav = within(screen.getByRole('navigation', { name: 'Navegação principal' }))
  expect(nav.getByRole('link', { name: 'Portfólio' })).toBeTruthy()
  expect(nav.queryByRole('link', { name: 'Contato' })).toBeNull()
  expect(nav.queryByRole('link', { name: 'Produtos' })).toBeNull()
  expect(screen.queryByRole('link', { name: 'Pedir orçamento pelo WhatsApp' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Fale conosco pelo WhatsApp' })).toBeNull()
  expect(screen.queryByText('Rua fictícia, 10')).toBeNull()
  await user.click(nav.getByRole('link', { name: 'Portfólio' }))
  expect(await screen.findByRole('heading', { name: 'Portfólio', level: 1 })).toBeTruthy()
})

it('reaproveita a referência do serviço publicado nos canais de orçamento e permite copiar a mensagem', async () => {
  const href = '/servicos/' + service.slug
  readSettings.mockResolvedValue(settings)
  listMenuEntries.mockResolvedValue([])
  listPublishedServices.mockResolvedValue([service])
  const user = userEvent.setup()
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  renderAt(href)
  await screen.findByRole('heading', { name: service.name })
  await waitFor(() => expect(screen.getByRole('link', { name: 'Pedir orçamento pelo WhatsApp' }).getAttribute('href')).toContain('Instala'))
  const link = screen.getByRole('link', { name: 'Pedir orçamento pelo WhatsApp' }) as HTMLAnchorElement
  const message = new URL(link.href).searchParams.get('text')!
  expect(message).toContain(service.name)
  expect(message).toContain(window.location.origin + href)
  expect(link.target).toBe('_blank')
  expect(screen.getByRole('link', { name: 'Solicitar orçamento' }).getAttribute('href')).toBe(link.href)
  expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: /WhatsApp/ }).getAttribute('href')).toBe(link.href)

  const trigger = screen.getByRole('button', { name: 'Fale conosco pelo WhatsApp' })
  trigger.focus()
  await user.keyboard('{Enter}')
  const dialog = within(screen.getByRole('dialog', { name: 'Fale com a JDF' }))
  expect(dialog.getByRole('textbox', { name: 'Mensagem sugerida' })).toHaveProperty('value', message)
  expect(dialog.getByRole('link', { name: 'Abrir WhatsApp' }).getAttribute('href')).toBe(link.href)
  await user.click(dialog.getByRole('button', { name: 'Copiar mensagem' }))
  expect(copy).toHaveBeenCalledWith(message)
  expect(await dialog.findByText('Mensagem copiada.')).toBeTruthy()
  copy.mockRejectedValueOnce(new Error('Cópia bloqueada'))
  await user.click(dialog.getByRole('button', { name: 'Copiar mensagem' }))
  await dialog.findByText(/O navegador bloqueou a cópia/)
  const field = dialog.getByRole('textbox', { name: 'Mensagem sugerida' }) as HTMLTextAreaElement
  expect(document.activeElement).toBe(field)
  expect(field.selectionEnd - field.selectionStart).toBe(message.length)
  await user.keyboard('{Escape}')
  await waitFor(() => expect(document.activeElement).toBe(trigger))
  await user.click(trigger)
  expect(screen.queryByText(/O navegador bloqueou a cópia/)).toBeNull()
  expect(readSettings).toHaveBeenCalledTimes(1)
  expect(listPublishedServices).toHaveBeenCalledTimes(1)
  expect(findMenuEntry).not.toHaveBeenCalled()
})

it('exibe destaque, lista e dropdown a partir dos mesmos serviços e permite navegar na galeria', async () => {
  readSettings.mockResolvedValue(settings)
  listMenuEntries.mockResolvedValue([])
  listPublishedServices.mockResolvedValue([service, otherService])
  const user = userEvent.setup()
  renderAt('/servicos')
  const featured = await screen.findByRole('region', { name: 'Serviços em destaque' })
  expect(await within(featured).findByRole('link', { name: `Ver detalhes de ${service.name}` })).toBeTruthy()
  expect(within(featured).queryByRole('button', { name: 'Próximo destaque' })).toBeNull()
  const featuredQuote = new URL(within(featured).getByRole('link', { name: 'Solicitar orçamento' }).getAttribute('href')!)
  expect(featuredQuote.searchParams.get('text')).toContain(service.name)
  expect(featuredQuote.searchParams.get('text')).toContain('/servicos/' + service.slug)
  const all = screen.getByRole('region', { name: 'Todos os serviços' })
  expect(within(all).getByRole('link', { name: service.name })).toBeTruthy()
  expect(within(all).getByRole('link', { name: otherService.name })).toBeTruthy()
  expect(within(all).getByText('Sem fotografia cadastrada')).toBeTruthy()

  const nav = within(screen.getByRole('navigation', { name: 'Navegação principal' }))
  await user.click(nav.getByRole('button', { name: 'Explorar serviços' }))
  const menu = within(screen.getByRole('dialog', { name: 'Opções de serviços' }))
  expect(menu.getByRole('link', { name: otherService.name })).toBeTruthy()
  await user.click(menu.getByRole('link', { name: service.name }))
  await screen.findByRole('heading', { name: service.name, level: 1 })
  const gallery = within(screen.getByRole('group', { name: 'Galeria de fotografias' }))
  expect(gallery.getByRole('button', { name: 'Ampliar foto 1 de 2' })).toBeTruthy()
  await user.click(gallery.getByRole('button', { name: /Ver foto 2/ }))
  expect(gallery.getByRole('button', { name: 'Ampliar foto 2 de 2' })).toBeTruthy()
  expect(gallery.getByRole('button', { name: /Ver foto 2/ }).getAttribute('aria-pressed')).toBe('true')
  await user.keyboard('{ArrowLeft}')
  expect(gallery.getByRole('button', { name: 'Ampliar foto 1 de 2' })).toBeTruthy()
  expect(await screen.findByRole('heading', { name: 'Etapas' })).toBeTruthy()
  expect(screen.getByText('Manutenção', { selector: 'strong' })).toBeTruthy()
  const related = screen.getByRole('region', { name: 'Outros serviços' })
  expect(within(related).getByRole('link', { name: otherService.name })).toBeTruthy()
  expect(within(related).queryByRole('link', { name: service.name })).toBeNull()
  await user.click(within(related).getByRole('link', { name: otherService.name }))
  await screen.findByRole('heading', { name: otherService.name, level: 1 })
  expect(within(screen.getByRole('region', { name: 'Outros serviços' })).getByRole('link', { name: service.name })).toBeTruthy()
  expect(listPublishedServices).toHaveBeenCalledTimes(1)
  expect(findMenuEntry).not.toHaveBeenCalled()
})

it.each(['rascunho', 'inexistente'])('apresenta a mesma indisponibilidade para slug %s', async (slug) => {
  readSettings.mockResolvedValue(settings)
  listPublishedServices.mockResolvedValue([service])
  renderAt('/servicos/' + slug)
  expect(await screen.findByRole('heading', { name: 'Serviço indisponível' })).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'Solicitar orçamento' })).toBeNull()
  expect(screen.queryByRole('heading', { name: service.name, level: 1 })).toBeNull()
})

it('recupera falha de consulta e oculta detalhes da seção desativada', async () => {
  readSettings.mockResolvedValue(settings)
  listPublishedServices.mockRejectedValueOnce(new Error('Falha fictícia')).mockResolvedValue([service])
  const user = userEvent.setup()
  renderAt('/servicos/' + service.slug)
  expect(await screen.findByRole('heading', { name: 'Serviços temporariamente indisponíveis' })).toBeTruthy()
  await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByRole('heading', { name: service.name, level: 1 })).toBeTruthy()
  readSettings.mockResolvedValue({ ...settings, sections: { ...settings.sections, services: false } })
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  document.dispatchEvent(new Event('visibilitychange'))
  expect(await screen.findByRole('heading', { name: 'Serviço indisponível' })).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'Solicitar orçamento' })).toBeNull()
})

it('mantém o estado de carregamento e disponibiliza a página sem ação de orçamento quando o número está inválido', async () => {
  readSettings.mockResolvedValue({ ...settings, whatsapp: '123' })
  let finish: (entries: PublicService[]) => void = () => {}
  listPublishedServices.mockReturnValue(new Promise<PublicService[]>((resolve) => { finish = resolve }))
  renderAt('/servicos/' + otherService.slug)
  await screen.findByRole('status', { name: 'Carregando serviço' })
  await waitFor(() => expect(listPublishedServices).toHaveBeenCalledTimes(1))
  await act(async () => finish([otherService]))
  expect(await screen.findByRole('heading', { name: otherService.name, level: 1 })).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'Solicitar orçamento' })).toBeNull()
})

it.each([undefined, '123'])('oculta todos os canais de WhatsApp quando o número é %s', async (whatsapp) => {
  readSettings.mockResolvedValue({ ...settings, whatsapp })
  listMenuEntries.mockResolvedValue([])
  renderAt('/contato')
  await screen.findByText('Rua fictícia, 10', { selector: 'main p' })
  expect(screen.queryByRole('link', { name: /WhatsApp/ })).toBeNull()
  expect(screen.queryByRole('button', { name: /WhatsApp/ })).toBeNull()
})

it('apresenta a empresa cadastrada e somente a fotografia institucional publicada e vigente', async () => {
  const timestamp = Timestamp.now()
  const base = { title: 'Institucional', status: 'PUBLISHED', active: true, background: 'institutional', createdAt: timestamp, updatedAt: timestamp }
  listPublishedBanners.mockResolvedValue([
    { ...base, id: 'rascunho', status: 'DRAFT', image: photos[1] },
    { ...base, id: 'campanha', background: 'promotion', image: photos[1] },
    { ...base, id: 'institucional', image: photos[0] },
  ])
  readSettings.mockResolvedValue({ ...settings, name: 'Empresa fictícia', sections: { services: true, portfolio: false, contact: true } })
  listMenuEntries.mockResolvedValue([])
  renderAt('/sobre')
  const main = within(screen.getByRole('main'))
  expect(await main.findByRole('heading', { name: 'Empresa fictícia' })).toBeTruthy()
  expect(main.getByText('Descrição fictícia da empresa.')).toBeTruthy()
  expect(main.getByText(/Crescendo junto/)).toBeTruthy()
  const photo = await main.findByRole('img', { name: photos[0]!.alt })
  expect(main.queryByRole('img', { name: photos[1]!.alt })).toBeNull()
  expect(main.getByRole('link', { name: 'Conheça nossos serviços' }).getAttribute('href')).toBe('/servicos')
  expect(main.queryByRole('link', { name: 'Explore o portfólio' })).toBeNull()
  expect(main.getByRole('link', { name: 'Fale com a JDF' }).getAttribute('href')).toBe('/contato')
  fireEvent.error(photo)
  expect(main.queryByRole('img', { name: photos[0]!.alt })).toBeNull()
  expect(screen.getByRole('main').querySelector('.institutional-brand-art')).toBeTruthy()
})

it('reaproveita a publicação na página e nos slides com navegação, QR Code e saída por Escape', async () => {
  const content = emptyInstitutional()
  content.sections.purpose.body = 'Missão fictícia para validação.'
  content.sections.purpose.details = 'Visão fictícia para validação.'
  content.sections.purpose.items = 'Valor fictício'
  content.sections.partners.items = 'Cliente fictício oculto'
  content.sections.partners.visible = false
  readInstitutional.mockResolvedValue({ content, revision: 'ficticia' })
  readSettings.mockResolvedValue(settings)
  listMenuEntries.mockResolvedValue([])
  const user = userEvent.setup()
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  renderAt('/sobre')
  const main = within(screen.getByRole('main'))
  expect(await main.findByText('Missão fictícia para validação.')).toBeTruthy()
  expect(main.queryByText('Cliente fictício oculto')).toBeNull()
  await user.click(main.getByRole('button', { name: 'Imprimir / PDF' }))
  await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
  const start = main.getByRole('button', { name: 'Iniciar apresentação' })
  await user.click(start)
  const modal = within(await screen.findByRole('dialog', { name: 'Apresentação institucional da JDF' }))
  expect(modal.getByRole('region', { name: 'Crescendo junto com você!' })).toBeTruthy()
  await user.keyboard('{ArrowRight}')
  expect(modal.getByText(settings.description)).toBeTruthy()
  await user.keyboard('{ArrowRight}')
  expect(modal.getByText('Missão fictícia para validação.')).toBeTruthy()
  await user.keyboard('{End}')
  expect(modal.getByRole('link', { name: 'Abrir contato da JDF' }).getAttribute('href')).toContain('https://wa.me/')
  expect(modal.getByRole('progressbar').getAttribute('value')).toBe(modal.getByRole('progressbar').getAttribute('max'))
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Apresentação institucional da JDF' })).toBeNull())
  expect(document.activeElement).toBe(start)
})

it('oferece canais válidos, horários e mapa sob demanda, com cópia do endereço', async () => {
  const today = days[businessWeekday(new Date())]
  const mapUrl = 'https://www.google.com/maps/search/?api=1&query=-22.1,-43.2'
  readSettings.mockResolvedValue({ ...settings, mapUrl, hours: `${today}: Fechado` })
  listMenuEntries.mockResolvedValue([])
  const user = userEvent.setup()
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  renderAt('/contato')
  const main = within(screen.getByRole('main'))
  expect((await main.findByRole('link', { name: /WhatsApp/ })).getAttribute('href')).toContain('https://wa.me/5511912345678?text=')
  expect(main.getByRole('link', { name: /Ligar para a loja/ }).getAttribute('href')).toBe('tel:+551134567890')
  expect(main.getByRole('link', { name: 'Instagram' }).getAttribute('href')).toBe(settings.socialLinks.instagram)
  expect(main.getByText('Fechado hoje')).toBeTruthy()
  expect(main.getByText('Hoje')).toBeTruthy()
  expect(main.getByRole('link', { name: 'Abrir rotas' }).getAttribute('href')).toContain('destination=-22.1%2C-43.2')
  const loadMap = main.getByRole('button', { name: 'Carregar mapa interativo' })
  expect(main.queryByTitle('Mapa interativo da localização da JDF')).toBeNull()
  loadMap.focus()
  await user.keyboard('{Enter}')
  const frame = main.getByTitle('Mapa interativo da localização da JDF')
  expect(frame.getAttribute('src')).toContain('https://www.openstreetmap.org/export/embed.html?')
  expect(main.getByRole('link', { name: 'Abrir mapa em outra aba' }).getAttribute('href')).toBe(mapUrl)
  fireEvent.load(frame)
  expect(main.queryByText('Carregando mapa…')).toBeNull()
  expect(main.getByRole('link', { name: 'Abrir mapa em outra aba' })).toBeTruthy()
  expect(main.getByTitle('Mapa interativo da localização da JDF')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Fale conosco pelo WhatsApp' })).toBeNull()
  await user.click(main.getByRole('button', { name: 'Copiar endereço' }))
  expect(copy).toHaveBeenCalledWith(settings.address)
  expect(await main.findByText('Endereço copiado.')).toBeTruthy()
  copy.mockRejectedValueOnce(new Error('Sem permissão'))
  await user.click(main.getByRole('button', { name: 'Copiar endereço' }))
  const field = await main.findByRole('textbox', { name: 'Endereço para copiar' })
  expect(document.activeElement).toBe(field)
  expect((field as HTMLTextAreaElement).value).toBe(settings.address)
})

it('oculta endereço, telefone e mapa incorporado ausentes e preserva um link de mapa curto cadastrado', async () => {
  const mapUrl = 'https://maps.app.goo.gl/ficticio'
  readSettings.mockResolvedValue({ catalogEnabled: false, mapUrl, phone: '123', whatsapp: '', socialLinks: { instagram: 'javascript:alert(1)' } })
  renderAt('/contato')
  const main = within(screen.getByRole('main'))
  expect((await main.findByRole('link', { name: 'Abrir mapa em outra aba' })).getAttribute('href')).toBe(mapUrl)
  expect(main.queryByRole('link', { name: /Ligar|WhatsApp|Instagram|Abrir rotas/ })).toBeNull()
  expect(main.queryByRole('button', { name: /Copiar endereço|Carregar mapa/ })).toBeNull()
  expect(main.queryByRole('heading', { name: 'Horários de atendimento' })).toBeNull()
})

it.each([
  { address: settings.address, phone: undefined },
  { address: undefined, phone: settings.phone },
])('mostra somente o endereço ou telefone disponível: %j', async ({ address, phone }) => {
  readSettings.mockResolvedValue({ catalogEnabled: false, address, phone })
  renderAt('/contato')
  const main = within(screen.getByRole('main'))
  await main.findByRole('heading', { name: address ? 'Localização' : 'Fale com a JDF' })
  expect(Boolean(main.queryByRole('link', { name: /Ligar para a loja/ }))).toBe(Boolean(phone))
  expect(Boolean(main.queryByRole('button', { name: 'Copiar endereço' }))).toBe(Boolean(address))
  expect(Boolean(main.queryByRole('link', { name: 'Abrir rotas' }))).toBe(Boolean(address))
  expect(main.queryByRole('button', { name: 'Carregar mapa interativo' })).toBeNull()
})

it('recupera falha da leitura e informa quando nenhum canal foi cadastrado', async () => {
  readSettings.mockRejectedValueOnce(new Error('Falha fictícia')).mockResolvedValue(null)
  const user = userEvent.setup()
  renderAt('/contato')
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('status')).toBeTruthy()
  expect(await main.findByRole('alert')).toBeTruthy()
  await user.click(main.getByRole('button', { name: 'Tentar novamente' }))
  expect(await main.findByText('Os canais de atendimento ainda não estão disponíveis.')).toBeTruthy()
  expect(main.queryByRole('button', { name: 'Copiar endereço' })).toBeNull()
  expect(main.queryByRole('link', { name: 'Abrir rotas' })).toBeNull()
})

it('mantém links essenciais quando a leitura falha e permite recuperar a navegação', async () => {
  readSettings.mockRejectedValueOnce(new Error('Falha fictícia')).mockResolvedValueOnce({ ...settings, sections: { portfolio: true } })
  const user = userEvent.setup()
  renderAt('/portfolio')
  expect(screen.queryByRole('button', { name: 'Fale conosco pelo WhatsApp' })).toBeNull()
  await screen.findByRole('heading', { name: 'Seção temporariamente indisponível' })
  expect(screen.queryByRole('button', { name: 'Fale conosco pelo WhatsApp' })).toBeNull()
  const nav = within(screen.getByRole('navigation', { name: 'Navegação principal' }))
  expect(nav.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/sobre'])
  await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByRole('heading', { name: 'Portfólio', level: 1 })).toBeTruthy()
  expect(nav.getByRole('link', { name: 'Portfólio' })).toBeTruthy()
})

it('abre opções dinâmicas, navega por categoria e mantém o destaque da seção', async () => {
  const entry = { label: 'Iluminação', slug: 'iluminacao', href: '/categorias/iluminacao' }
  readSettings.mockResolvedValue(settings)
  listMenuEntries.mockImplementation(async (kind) => kind === 'products' ? [entry] : [])
  findMenuEntry.mockResolvedValue(entry)
  const user = userEvent.setup()
  renderAt('/')
  const nav = within(screen.getByRole('navigation', { name: 'Navegação principal' }))
  await user.click(await nav.findByRole('button', { name: 'Explorar produtos' }))
  const options = screen.getByRole('dialog', { name: 'Opções de produtos' })
  await user.click(await within(options).findByRole('link', { name: 'Iluminação' }))
  expect(await screen.findByRole('heading', { name: 'Iluminação', level: 1 })).toBeTruthy()
  expect(nav.getByRole('link', { name: 'Produtos' }).getAttribute('aria-current')).toBe('page')
  expect(findMenuEntry).toHaveBeenCalledWith('products', 'iluminacao')
  await user.click(screen.getByRole('button', { name: 'Abrir menu' }))
  const mobile = within(screen.getByRole('navigation', { name: 'Navegação móvel' }))
  expect(mobile.getByRole('button', { name: 'Produtos' }).getAttribute('aria-expanded')).toBe('true')
  expect(mobile.getByRole('link', { name: 'Iluminação' }).getAttribute('aria-current')).toBe('page')
})
