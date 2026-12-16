import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CompanySettingsPage } from './CompanySettingsPage'
import { UnsavedChangesProvider } from '@/modules/admin-panel/unsaved-changes'

const store = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }))
vi.mock('./settings-store', () => ({
  readSettings: store.read, saveSettings: store.save, SettingsConflict: class extends Error {},
}))

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

afterEach(() => { cleanup(); vi.resetAllMocks(); vi.unstubAllGlobals() })

function open() {
  render(<RouterProvider router={createMemoryRouter([
    { path: '/', element: <h1>Loja</h1> },
    { path: '/admin/configuracoes', element: (
      <UnsavedChangesProvider><Link to="/">Ver loja</Link><CompanySettingsPage /></UnsavedChangesProvider>
    ) },
  ], { initialEntries: ['/admin/configuracoes'] })} />)
}

it('rejeita URL inválida, preserva a edição após erro de gravação e permite salvar antes de sair', async () => {
  const user = userEvent.setup()
  store.read.mockResolvedValue({ catalogEnabled: true })
  store.save.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined)
  open()

  await user.click(await screen.findByRole('tab', { name: 'Contato e redes sociais' }))
  await user.type(screen.getByLabelText('Telefone'), '1123456789')
  await user.click(screen.getByRole('tab', { name: 'Localização' }))
  await user.type(screen.getByLabelText('Link de compartilhamento'), 'link inválido')
  await user.click(screen.getByRole('tab', { name: 'Visibilidade da vitrine' }))
  await user.click(screen.getByRole('switch', { name: 'Catálogo' }))
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  expect(await screen.findByText('Informe um link HTTPS válido.')).toBeTruthy()
  expect(store.save).not.toHaveBeenCalled()
  const map = screen.getByLabelText('Link de compartilhamento')
  expect(screen.getByRole('tab', { name: 'Localização' }).getAttribute('aria-selected')).toBe('true')

  await user.clear(map)
  await user.type(map, 'https://maps.google.com/example')
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  await screen.findByText(/Não foi possível salvar\. Seus dados/)
  expect(map).toHaveProperty('value', 'https://maps.google.com/example')
  await user.click(screen.getByRole('tab', { name: 'Contato e redes sociais' }))
  expect(screen.getByLabelText('Telefone')).toHaveProperty('value', '(11) 2345-6789')
  await user.click(screen.getByRole('tab', { name: 'Visibilidade da vitrine' }))
  expect(screen.getByRole('switch', { name: 'Catálogo' }).getAttribute('aria-checked')).toBe('false')

  await user.click(screen.getByRole('link', { name: 'Ver loja' }))
  await user.click(await screen.findByRole('button', { name: 'Salvar e sair' }))
  await screen.findByRole('heading', { name: 'Loja' })
  expect(store.save).toHaveBeenLastCalledWith(expect.objectContaining({
    phone: '(11) 2345-6789', mapUrl: 'https://maps.google.com/example', catalogEnabled: false,
  }), { catalogEnabled: true })
})

it('permite descartar a edição e mantém a versão carregada', async () => {
  const user = userEvent.setup()
  store.read.mockResolvedValue({ name: 'Empresa fictícia', catalogEnabled: false })
  open()
  const name = await screen.findByLabelText('Nome da empresa')
  await user.clear(name)
  await user.type(name, 'Rascunho')
  expect(screen.queryByRole('heading', { name: 'Prévia pública' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Visualizar prévia' }))
  expect(await screen.findByRole('heading', { name: 'Rascunho' })).toBeTruthy()
  await user.keyboard('{Escape}')
  await user.click(screen.getByRole('button', { name: 'Descartar' }))
  await waitFor(() => expect(name).toHaveProperty('value', 'Empresa fictícia'))
  expect(store.save).not.toHaveBeenCalled()
})

it('preenche o endereço pelo CEP e preserva o número editado', async () => {
  const user = userEvent.setup()
  store.read.mockResolvedValue(null)
  const fetch = vi.fn().mockResolvedValue(Response.json({
    logradouro: 'Rua fictícia', bairro: 'Bairro fictício', localidade: 'São Paulo', uf: 'SP',
  }))
  vi.stubGlobal('fetch', fetch)
  open()
  await user.click(await screen.findByRole('tab', { name: 'Localização' }))
  await user.type(screen.getByLabelText('CEP'), '12345678')
  await user.type(screen.getByLabelText('Número'), '24')
  await user.click(screen.getByRole('button', { name: 'Buscar CEP' }))
  await screen.findByText(/Confira os dados encontrados/)
  expect(screen.getByLabelText('CEP')).toHaveProperty('value', '12345-678')
  expect(screen.getByLabelText('Rua')).toHaveProperty('value', 'Rua fictícia')
  expect(screen.getByLabelText('Número')).toHaveProperty('value', '24')
  expect(fetch).toHaveBeenCalledWith('https://viacep.com.br/ws/12345678/json/', expect.objectContaining({ signal: expect.anything() }))
})

it('copia os horários e o intervalo aos dias escolhidos', async () => {
  const user = userEvent.setup()
  store.read.mockResolvedValue(null)
  store.save.mockResolvedValue(undefined)
  open()
  await user.click(await screen.findByRole('tab', { name: 'Horários de funcionamento' }))
  await user.click(screen.getByRole('switch', { name: 'Segunda-feira · aberto ou fechado' }))
  fireEvent.change(screen.getByLabelText('Abertura · Segunda-feira'), { target: { value: '08:00' } })
  fireEvent.change(screen.getByLabelText('Fechamento · Segunda-feira'), { target: { value: '18:00' } })
  await user.click(screen.getByRole('button', { name: 'Adicionar intervalo' }))
  fireEvent.change(screen.getByLabelText('Início do intervalo · Segunda-feira'), { target: { value: '12:00' } })
  fireEvent.change(screen.getByLabelText('Fim do intervalo · Segunda-feira'), { target: { value: '13:00' } })
  await user.click(screen.getByRole('button', { name: 'Copiar horários · Segunda-feira' }))
  const dialog = within(await screen.findByRole('dialog', { name: 'Copiar horários' }))
  await user.click(dialog.getByRole('checkbox', { name: 'Terça-feira' }))
  await user.click(dialog.getByRole('button', { name: 'Aplicar horários' }))
  expect(screen.getByLabelText('Fim do intervalo · Terça-feira')).toHaveProperty('value', '13:00')
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  await screen.findByText('Configurações salvas.')
  expect(store.save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    hours: 'Segunda-feira: 08:00 às 18:00 (intervalo de 12:00 às 13:00)\nTerça-feira: 08:00 às 18:00 (intervalo de 12:00 às 13:00)',
  }), null)
})
