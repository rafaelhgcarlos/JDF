import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { appRoutes } from '@/app/App'

const readSettings = vi.hoisted(() => vi.fn())
vi.mock('@/modules/company-settings/settings-store', () => ({ readSettings }))
vi.mock('@/modules/banners/PublicBanners', () => ({ PublicBanners: () => null }))
const listMenuEntries = vi.hoisted(() => vi.fn())
const findMenuEntry = vi.hoisted(() => vi.fn())
vi.mock('./public-menu-store', () => ({ listMenuEntries, findMenuEntry }))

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

afterEach(() => { cleanup(); readSettings.mockReset(); listMenuEntries.mockReset(); findMenuEntry.mockReset(); vi.restoreAllMocks() })

it('sincroniza a navegação, o rodapé e o menu móvel, incluindo foco e página atual', async () => {
  readSettings.mockResolvedValue(settings)
  listMenuEntries.mockResolvedValue([])
  const user = userEvent.setup()
  renderAt('/servicos')
  await screen.findByText('Conteúdo em preparação.')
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
  const entry = { label: 'Instalação elétrica & manutenção', slug: 'instalacao-eletrica', href: '/servicos/instalacao-eletrica' }
  readSettings.mockResolvedValue(settings)
  listMenuEntries.mockImplementation(async (kind) => kind === 'services' ? [entry] : [])
  findMenuEntry.mockResolvedValue(entry)
  const user = userEvent.setup()
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  renderAt(entry.href)
  await screen.findByRole('heading', { name: entry.label })
  await waitFor(() => expect(screen.getByRole('link', { name: 'Pedir orçamento pelo WhatsApp' }).getAttribute('href')).toContain('Instala'))
  const link = screen.getByRole('link', { name: 'Pedir orçamento pelo WhatsApp' }) as HTMLAnchorElement
  const message = new URL(link.href).searchParams.get('text')!
  expect(message).toContain(entry.label)
  expect(message).toContain(window.location.origin + entry.href)
  expect(link.target).toBe('_blank')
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
})

it.each([undefined, '123'])('oculta todos os canais de WhatsApp quando o número é %s', async (whatsapp) => {
  readSettings.mockResolvedValue({ ...settings, whatsapp })
  listMenuEntries.mockResolvedValue([])
  renderAt('/contato')
  await screen.findByText('Rua fictícia, 10', { selector: 'main p' })
  expect(screen.queryByRole('link', { name: /WhatsApp/ })).toBeNull()
  expect(screen.queryByRole('button', { name: /WhatsApp/ })).toBeNull()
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
