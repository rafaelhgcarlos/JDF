import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FirebaseError } from 'firebase/app'
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router'
import type { InitialEntry } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/shared/theme/theme-provider'
import AdminRoutes from './AdminRoutes'
import type { AccessObservation, AdminIdentity } from './admin-auth-service'

const service = vi.hoisted(() => ({ watchIdentity: vi.fn(), watchAccess: vi.fn(), signIn: vi.fn(), signOut: vi.fn(), recover: vi.fn() }))
vi.mock('./admin-auth-service', async (importOriginal) => ({ ...await importOriginal<typeof import('./admin-auth-service')>(), adminAuthService: service }))

const administrator = { uid: 'admin-ficticio', email: 'admin@jdf.example.test', displayName: null }
const greeting = /^(Bom dia|Boa tarde|Boa noite)!$/
let identity: (value: AdminIdentity | null) => void
let access: (value: AccessObservation) => void
let failAccess: (error: unknown) => void
let initialIdentity: AdminIdentity | null

beforeEach(() => {
  // Radix uses ResizeObserver for the native form control in a real browser.
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  initialIdentity = null
  service.watchIdentity.mockImplementation((listener) => {
    identity = listener
    queueMicrotask(() => listener(initialIdentity))
    return vi.fn()
  })
  service.watchAccess.mockImplementation((_uid, listener, fail) => {
    access = listener
    failAccess = fail
    return vi.fn()
  })
  service.signIn.mockResolvedValue(undefined)
  service.signOut.mockImplementation(async () => { identity(null) })
  service.recover.mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

function CurrentLocation() {
  const { pathname, search } = useLocation()
  return <output aria-label="Endereço atual">{pathname + search}</output>
}

function open(entry: InitialEntry = '/admin/login') {
  const router = createMemoryRouter([{
    element: <ThemeProvider><Outlet /><CurrentLocation /></ThemeProvider>,
    children: [
      { path: '/admin/*', element: <AdminRoutes /> },
      { path: '/', element: <h1>Loja JDF</h1> },
    ],
  }], { initialEntries: [entry] })
  render(<RouterProvider router={router} />)
}

async function fillLogin(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('E-mail'), administrator.email)
  await user.type(screen.getByLabelText('Senha'), 'senha-somente-fixture')
}

it('redireciona o acesso direto e volta ao endereço interno após verificar a autorização', async () => {
  const user = userEvent.setup()
  open('/admin?origem=teste')
  await fillLogin(user)
  expect(screen.getByLabelText('Endereço atual').textContent).toBe('/admin/login')
  expect(screen.getByRole('checkbox', { name: 'Manter conectado' }).getAttribute('aria-checked')).toBe('false')
  await user.click(screen.getByRole('checkbox', { name: 'Manter conectado' }))
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(service.signIn).toHaveBeenCalledWith({ email: administrator.email, password: 'senha-somente-fixture', remember: true })

  act(() => identity(administrator))
  act(() => access('unverified'))
  expect(screen.getByRole('heading', { name: 'Verificando permissões' })).toBeTruthy()
  expect(screen.queryByRole('heading', { name: greeting })).toBeNull()
  act(() => access('allowed'))
  await screen.findByRole('heading', { name: greeting })
  expect(screen.getByLabelText('Endereço atual').textContent).toBe('/admin?origem=teste')
  await user.click(screen.getByRole('button', { name: /Menu do administrador/ }))
  await user.click(await screen.findByRole('menuitem', { name: 'Encerrar sessão' }))
  await screen.findByRole('heading', { name: 'Bem-vindo de volta' })
  expect(screen.queryByText(administrator.email)).toBeNull()
})

it('mostra apenas os módulos disponíveis, recolhe a sidebar e permite voltar à loja pelo menu móvel', async () => {
  const user = userEvent.setup()
  initialIdentity = administrator
  open('/admin')
  await screen.findByRole('heading', { name: 'Verificando permissões' })
  act(() => access('allowed'))
  await screen.findByRole('heading', { name: greeting })

  const sidebar = within(screen.getByRole('navigation', { name: 'Menu lateral' }))
  const bottom = within(screen.getByRole('navigation', { name: 'Navegação inferior' }))
  expect(sidebar.getAllByRole('link')).toHaveLength(6)
  const catalog = sidebar.getByRole('button', { name: 'Catálogo' })
  await user.click(catalog)
  expect(sidebar.getByRole('link', { name: 'Categorias' }).getAttribute('href')).toBe('/admin/categorias')
  expect(sidebar.getByRole('link', { name: 'Marcas' }).getAttribute('href')).toBe('/admin/marcas')
  await user.click(catalog)
  expect(sidebar.queryByRole('link', { name: 'Produtos' })).toBeNull()
  expect(bottom.getByRole('link', { name: 'Serviços' }).getAttribute('href')).toBe('/admin/servicos')
  expect(sidebar.getByRole('link', { name: 'Configurações' }).getAttribute('href')).toBe('/admin/configuracoes')
  expect(sidebar.getByRole('link', { name: 'Banners' }).getAttribute('href')).toBe('/admin/banners')
  expect(sidebar.getByRole('link', { name: 'Institucional' }).getAttribute('href')).toBe('/admin/institucional')
  expect(bottom.getByRole('link', { name: 'Portfólio' }).getAttribute('href')).toBe('/admin/portfolio')
  await user.click(screen.getByRole('button', { name: 'Criar novo' }))
  expect((await screen.findByRole('menuitem', { name: 'Novo serviço' })).getAttribute('href')).toBe('/admin/servicos/novo')
  expect(screen.getByRole('menuitem', { name: 'Novo banner' }).getAttribute('href')).toBe('/admin/banners/novo')
  expect(screen.getByRole('menuitem', { name: 'Novo trabalho realizado' }).getAttribute('href')).toBe('/admin/portfolio/novo')
  await user.keyboard('{Escape}')
  expect(sidebar.getByRole('link', { name: 'Início' }).getAttribute('aria-current')).toBe('page')
  expect(bottom.getByRole('link', { name: 'Início' }).getAttribute('aria-current')).toBe('page')
  await user.click(screen.getByRole('button', { name: 'Recolher menu lateral' }))
  expect(screen.getByRole('button', { name: 'Expandir menu lateral' }).getAttribute('aria-expanded')).toBe('false')
  expect(sidebar.getByRole('link', { name: 'Início' })).toBeTruthy()

  const more = bottom.getByRole('button', { name: 'Mais' })
  await user.click(more)
  const opened = within(await screen.findByRole('dialog', { name: 'Mais opções' }))
  expect(opened.getByRole('link', { name: 'Institucional' }).getAttribute('href')).toBe('/admin/institucional')
  await waitFor(() => expect(document.activeElement).toBe(opened.getByRole('heading', { name: 'Mais opções' })))
  await user.click(opened.getByRole('button', { name: 'Catálogo' }))
  expect(opened.getByRole('link', { name: 'Marcas' }).getAttribute('href')).toBe('/admin/marcas')
  const theme = opened.getByRole('button', { name: 'Alterar tema' })
  await user.click(theme)
  await user.click(await screen.findByRole('menuitemradio', { name: 'Escuro' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  await waitFor(() => expect(document.activeElement).toBe(theme))
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(more)
  await user.click(more)
  const sheet = within(await screen.findByRole('dialog', { name: 'Mais opções' }))
  await user.click(sheet.getByRole('link', { name: 'Ver loja' }))
  await screen.findByRole('heading', { name: 'Loja JDF' })
  expect(service.signOut).not.toHaveBeenCalled()
})

it.each([
  [8, 'Rafael Carlos', 'Bom dia, Rafael!'],
  [14, null, 'Boa tarde!'],
  [20, 'admin@jdf.example.test', 'Boa noite!'],
])('usa a saudação das %i horas e somente o nome de exibição válido', async (hour, displayName, title) => {
  vi.setSystemTime(new Date(2026, 11, 16, hour))
  try {
    initialIdentity = { ...administrator, displayName }
    open('/admin')
    await screen.findByRole('heading', { name: 'Verificando permissões' })
    act(() => access('allowed'))
    const heading = await screen.findByRole('heading', { name: title })
    expect(heading.textContent).not.toContain(administrator.email)
  } finally {
    vi.useRealTimers()
  }
})

it.each(['https://example.test/admin', '//example.test/admin', '/admin/login', '/admin/nao-cadastrada', '/admin\\@example.test'])(
  'descarta o destino não permitido %s durante a restauração', async (returnTo) => {
    initialIdentity = administrator
    open({ pathname: '/admin/login', state: { returnTo } })
    await screen.findByRole('heading', { name: 'Verificando permissões' })
    act(() => access('allowed'))
    await screen.findByRole('heading', { name: greeting })
    expect(screen.getByLabelText('Endereço atual').textContent).toBe('/admin')
  },
)

it('restaura a sessão, evita listeners duplicados e retira o painel quando a sessão expira', async () => {
  initialIdentity = administrator
  open('/admin')
  await screen.findByRole('heading', { name: 'Verificando permissões' })
  act(() => access('allowed'))
  act(() => identity(administrator))
  expect(service.watchAccess).toHaveBeenCalledTimes(1)
  act(() => identity(null))
  expect(await screen.findByText('Sua sessão expirou. Entre novamente para continuar.')).toBeTruthy()
  expect(screen.queryByRole('heading', { name: greeting })).toBeNull()
})

it('encerra a sessão após revogação e oferece retorno ao login', async () => {
  const user = userEvent.setup()
  initialIdentity = administrator
  open('/admin')
  await screen.findByRole('heading', { name: 'Verificando permissões' })
  act(() => access('allowed'))
  await screen.findByRole('heading', { name: greeting })
  act(() => access('denied'))
  await screen.findByRole('heading', { name: 'Acesso restrito' })
  expect(screen.queryByRole('heading', { name: greeting })).toBeNull()
  await waitFor(() => expect(service.signOut).toHaveBeenCalled())
  await user.click(screen.getByRole('button', { name: 'Voltar ao login' }))
  await screen.findByRole('heading', { name: 'Bem-vindo de volta' })
})

it('diferencia falha temporária de acesso negado e reverifica a sessão ao tentar novamente', async () => {
  const user = userEvent.setup()
  initialIdentity = administrator
  open('/admin')
  await screen.findByRole('heading', { name: 'Verificando permissões' })
  act(() => failAccess(new FirebaseError('unavailable', 'detalhes internos')))
  await screen.findByRole('heading', { name: 'Não foi possível verificar suas permissões' })
  expect(service.signOut).not.toHaveBeenCalled()
  expect(screen.queryByText('detalhes internos')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  await screen.findByRole('heading', { name: 'Verificando permissões' })
  act(() => access('allowed'))
  await screen.findByRole('heading', { name: greeting })
})

it('valida campos e move o foco, permite mostrar a senha e envia por Enter', async () => {
  const user = userEvent.setup()
  service.signIn.mockRejectedValue(new FirebaseError('auth/invalid-credential', 'código interno'))
  open()
  await user.click(await screen.findByRole('button', { name: 'Entrar' }))
  const email = screen.getByLabelText('E-mail')
  const password = screen.getByLabelText('Senha')
  expect(await screen.findByText('Informe seu e-mail.')).toBeTruthy()
  expect(screen.getByText('Informe sua senha.')).toBeTruthy()
  expect(document.activeElement).toBe(email)
  await user.type(email, 'inválido')
  await user.keyboard('{Enter}')
  expect(await screen.findByText('Informe um e-mail válido.')).toBeTruthy()
  await user.clear(email)
  await user.type(email, administrator.email)
  await user.type(password, 'senha-ficticia')
  await user.click(screen.getByRole('button', { name: 'Mostrar senha' }))
  expect(password.getAttribute('type')).toBe('text')
  await user.click(screen.getByRole('button', { name: 'Ocultar senha' }))
  expect(password.getAttribute('type')).toBe('password')
  password.focus()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'E-mail ou senha inválidos.')
})

it('bloqueia novos envios enquanto autentica, mesmo quando o submit é acionado novamente', async () => {
  const user = userEvent.setup()
  service.signIn.mockReturnValue(new Promise(() => {}))
  open()
  await fillLogin(user)
  const button = screen.getByRole('button', { name: 'Entrar' }) as HTMLButtonElement
  await user.click(button)
  expect(await screen.findByRole('button', { name: 'Entrando…' })).toHaveProperty('disabled', true)
  if (!button.form) throw new Error('Formulário ausente')
  fireEvent.submit(button.form)
  await act(async () => {})
  expect(service.signIn).toHaveBeenCalledTimes(1)
})

it('confirma a recuperação com texto genérico e controla o reenvio', async () => {
  const user = userEvent.setup()
  open('/admin/recuperar-senha')
  await user.type(await screen.findByLabelText('E-mail'), 'conta-desconhecida@jdf.example.test')
  await user.click(screen.getByRole('button', { name: 'Enviar instruções' }))
  const heading = await screen.findByRole('heading', { name: 'Confira seu e-mail' })
  expect(document.activeElement).toBe(heading)
  expect(screen.getByText(/Se houver uma conta/)).toBeTruthy()
  expect(screen.getByRole('button', { name: /Reenviar em/ })).toHaveProperty('disabled', true)
  expect(service.recover).toHaveBeenCalledTimes(1)
})

it('alterna tema escuro e claro pelo seletor compartilhado', async () => {
  const user = userEvent.setup()
  open()
  await screen.findByRole('heading', { name: 'Bem-vindo de volta' })
  const trigger = screen.getByRole('button', { name: 'Alterar tema' })
  await user.click(trigger)
  await user.click(await screen.findByRole('menuitemradio', { name: 'Escuro' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  await user.click(trigger)
  await user.click(await screen.findByRole('menuitemradio', { name: 'Claro' }))
  expect(document.documentElement.dataset.theme).toBe('light')
})

it('mantém retorno único no cabeçalho e adapta o logotipo horizontal ao tema', async () => {
  const user = userEvent.setup()
  open()
  await screen.findByRole('heading', { name: 'Bem-vindo de volta' })

  expect(screen.getAllByRole('link', { name: 'Voltar ao site' })).toHaveLength(1)
  const [desktopLogo, mobileLogo] = document.querySelectorAll('img')
  expect(desktopLogo?.getAttribute('src')).toContain('logo-jdf-orange.webp')
  expect(mobileLogo?.getAttribute('src')).toContain('logo-jdf-black.webp')

  await user.click(screen.getByRole('button', { name: 'Alterar tema' }))
  await user.click(await screen.findByRole('menuitemradio', { name: 'Escuro' }))
  expect(mobileLogo?.getAttribute('src')).toContain('logo-jdf-orange.webp')
})
