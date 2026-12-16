import { cleanup, render, screen, waitFor } from '@testing-library/react'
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

  const phone = await screen.findByLabelText('Telefone')
  await user.type(phone, '1123456789')
  const map = screen.getByLabelText('Link do Google Maps')
  await user.type(map, 'link inválido')
  await user.click(screen.getByRole('switch', { name: 'Catálogo' }))
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  expect(await screen.findByText('Informe um link HTTPS válido.')).toBeTruthy()
  expect(store.save).not.toHaveBeenCalled()
  expect(phone).toHaveProperty('value', '(11) 2345-6789')

  await user.clear(map)
  await user.type(map, 'https://maps.google.com/example')
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  await screen.findByText(/Não foi possível salvar\. Seus dados/)
  expect(map).toHaveProperty('value', 'https://maps.google.com/example')
  expect(phone).toHaveProperty('value', '(11) 2345-6789')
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
  expect(screen.getByText('Rascunho')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Descartar alterações' }))
  await waitFor(() => expect(name).toHaveProperty('value', 'Empresa fictícia'))
  expect(store.save).not.toHaveBeenCalled()
})
