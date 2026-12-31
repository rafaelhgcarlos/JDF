import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import userEvent from '@testing-library/user-event'
import { Timestamp } from 'firebase/firestore'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { UnsavedChangesProvider } from '@/modules/admin-panel/unsaved-changes'
import { CategoriesPage, BrandsPage } from './CatalogPage'
import { fieldsOf, indexCatalog, validate } from './classification-model'
import type { Item } from './classification-model'

const store = vi.hoisted(() => ({ listCatalog: vi.fn(), saveItem: vi.fn(), inUse: vi.fn(), deleteItem: vi.fn(), reorder: vi.fn() }))
vi.mock('./classification-store', async importOriginal => ({ ...await importOriginal<typeof import('./classification-store')>(), ...store }))
vi.mock('@/modules/admin-auth/admin-auth-context', () => ({ useAdminAuth: () => ({ state: { kind: 'authorized', identity: { uid: 'ficticio' } } }) }))
const readSettings = vi.hoisted(() => vi.fn(async () => ({ catalogEnabled: false })))
vi.mock('@/modules/company-settings/settings-store', () => ({ readSettings }))
vi.mock('@/shared/images/prepare-image', () => ({ prepareImage: vi.fn(async () => new File(['teste'], 'teste.png', { type: 'image/png' })) }))
vi.mock('@/shared/images/image-client', () => ({ adminToken: async () => 'ficticio', sendImage: async () => { throw new Error('Falha no envio.') } }))
const date = Timestamp.fromMillis(1)
const first: Item = {
  id: 'um', name: 'Elétrica', slug: 'eletrica', order: 0, status: 'PUBLISHED', active: true, createdAt: date, updatedAt: date,
  image: { id: 'imagem', alt: 'Imagem anterior', url: 'https://example.test/antiga.png', width: 100, height: 40 },
}
const second: Item = { ...first, id: 'dois', name: 'Fios', slug: 'fios', order: 1, active: false, status: 'DRAFT' }

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  store.listCatalog.mockResolvedValue({ kind: 'categories', items: [first, second] })
  store.saveItem.mockResolvedValue('um')
})
afterEach(() => { cleanup(); vi.resetAllMocks(); vi.unstubAllGlobals() })

function setup(brand = false) {
  const router = createMemoryRouter([{ path: '/', element: <UnsavedChangesProvider>{brand ? <BrandsPage /> : <CategoriesPage />}</UnsavedChangesProvider> }])
  render(<RouterProvider router={router} />)
  return userEvent.setup()
}

it('reutiliza as leituras ao reabrir o editor sob StrictMode', async () => {
  const router = createMemoryRouter([{ path: '/', element: <UnsavedChangesProvider><CategoriesPage /></UnsavedChangesProvider> }])
  render(<StrictMode><RouterProvider router={router} /></StrictMode>)
  const user = userEvent.setup()
  const create = await screen.findByRole('button', { name: 'Nova categoria' })
  for (let i = 0; i < 2; i++) {
    await user.click(create)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  }
  expect(store.listCatalog).toHaveBeenCalledTimes(1)
  expect(readSettings).toHaveBeenCalledTimes(1)
})

it('detecta nomes e identificadores duplicados em registros antigos mesmo ao editar o último', () => {
  const duplicate = { ...first, id: 'antigo', name: 'eletrica' }
  const index = indexCatalog([first, duplicate])
  expect(validate(fieldsOf(duplicate), index, duplicate.id)).toEqual({
    name: 'Esse nome já está cadastrado.',
    slug: 'Esse slug já está em uso.',
  })
})

it('gera o slug, preserva sua edição manual, impede nomes repetidos e protege a saída', async () => {
  const user = setup()
  await user.click(await screen.findByRole('button', { name: 'Nova categoria' }))
  const dialog = within(screen.getByRole('dialog'))
  const name = dialog.getByLabelText('Nome')
  await user.type(name, '  Iluminação   & Fios ')
  expect(dialog.getByText('/categorias/iluminacao-fios')).toBeTruthy()
  expect(dialog.queryByLabelText('Endereço')).toBeNull()
  await user.click(dialog.getByRole('button', { name: 'Editar' }))
  const slug = dialog.getByLabelText('Endereço')
  expect((slug as HTMLInputElement).value).toBe('iluminacao-fios')
  await user.clear(slug)
  await user.type(slug, 'personalizado')
  await user.clear(name)
  await user.type(name, 'eletrica')
  expect((slug as HTMLInputElement).value).toBe('personalizado')
  expect(dialog.getByRole('alert').textContent).toContain('já está cadastrado')
  await user.click(dialog.getByRole('button', { name: 'Salvar' }))
  expect(store.saveItem).not.toHaveBeenCalled()
  await user.keyboard('{Escape}')
  await user.click(await screen.findByRole('button', { name: 'Voltar à edição' }))
  expect((name as HTMLInputElement).value).toBe('eletrica')
  await user.clear(name)
  await user.type(name, 'Outro nome')
  store.saveItem.mockRejectedValueOnce(new Error('Falha'))
  await user.click(dialog.getByRole('button', { name: 'Salvar' }))
  expect((await dialog.findByRole('alert')).textContent).toContain('Não foi possível salvar')
  expect((name as HTMLInputElement).value).toBe('Outro nome')
  await user.click(dialog.getByRole('button', { name: 'Salvar' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(store.saveItem).toHaveBeenCalledTimes(2)
})

it('mantém filtros e paginação ao entrar na organização e grava somente ao confirmar', async () => {
  const user = setup()
  await user.type(await screen.findByRole('searchbox'), 'eletrica')
  expect(screen.queryByRole('button', { name: 'Editar Fios' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Organizar' }))
  await user.click(screen.getByRole('button', { name: 'Mover Fios para cima' }))
  expect(store.reorder).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Salvar ordem' }))
  expect(store.reorder).toHaveBeenCalledWith(expect.anything(), [second, first])
  expect((await screen.findByRole('searchbox') as HTMLInputElement).value).toBe('eletrica')
})

it('oferece ocultar quando há dependências e pede confirmação para excluir', async () => {
  const user = setup()
  store.inUse.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
  await user.click(await screen.findByRole('button', { name: 'Ações de Elétrica' }))
  await user.click(screen.getByRole('menuitem', { name: 'Excluir' }))
  expect((await screen.findByRole('alertdialog')).textContent).toContain('Exclusão bloqueada')
  await user.click(screen.getByRole('button', { name: 'Ocultar' }))
  expect(store.saveItem).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ visible: false }), first)
  expect(store.deleteItem).not.toHaveBeenCalled()
  await user.click(await screen.findByRole('button', { name: 'Ações de Fios' }))
  await user.click(screen.getByRole('menuitem', { name: 'Excluir' }))
  await user.click(await screen.findByRole('button', { name: 'Excluir' }))
  expect(store.deleteItem).toHaveBeenCalledWith(expect.anything(), second)
})

it('preserva o logotipo anterior ao falhar a substituição sem recortar a imagem', async () => {
  store.listCatalog.mockResolvedValue({ kind: 'brands', items: [first] })
  const user = setup(true)
  vi.stubGlobal('URL', class extends URL { static createObjectURL() { return 'blob:ficticio' } static revokeObjectURL() {} })
  await user.click(await screen.findByRole('button', { name: 'Editar Elétrica' }))
  expect(screen.queryByRole('button', { name: 'Recortar' })).toBeNull()
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
  fireEvent.change(input, { target: { files: [new File(['teste'], 'teste.png', { type: 'image/png' })] } })
  const preview = await screen.findByAltText('Prévia do logotipo')
  Object.defineProperties(preview, { naturalWidth: { value: 100 }, naturalHeight: { value: 40 } })
  fireEvent.load(preview)
  await user.click(screen.getByRole('button', { name: 'Usar logotipo' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Falha no envio.')
  await user.click(screen.getByRole('button', { name: 'Cancelar seleção' }))
  expect(within(screen.getByRole('dialog')).getByAltText('Imagem anterior').getAttribute('src')).toBe(first.image?.url)
  expect(store.saveItem).not.toHaveBeenCalled()
})

it('mostra o carregamento, permite tentar novamente e pagina os resultados filtrados', async () => {
  const data = Array.from({ length: 21 }, (_, i) => ({ ...first, name: 'Grupo ' + i, slug: 'grupo-' + i, id: String(i) }))
  store.listCatalog.mockRejectedValueOnce(new Error('Offline')).mockResolvedValue({ kind: 'categories', items: data })
  const user = setup()
  expect(screen.getByRole('status', { name: 'Carregando registros' })).toBeTruthy()
  await user.click(await screen.findByRole('button', { name: 'Atualizar lista' }))
  await user.click(await screen.findByRole('button', { name: 'Próxima página' }))
  expect(screen.getByRole('button', { name: 'Editar Grupo 20' })).toBeTruthy()
  await user.selectOptions(screen.getByRole('combobox', { name: 'Visibilidade' }), 'hidden')
  expect(screen.getByText('Nenhum resultado')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Limpar busca e filtros' }))
  expect(screen.getByText('Página 1 de 2')).toBeTruthy()
})

it('oferece a primeira criação quando a lista está vazia', async () => {
  store.listCatalog.mockResolvedValue({ kind: 'brands', items: [] })
  const user = setup(true)
  expect(await screen.findByText('Nenhuma marca cadastrada')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Nova marca' }))
  expect(screen.getByRole('dialog', { name: 'Nova marca' })).toBeTruthy()
})

it('preserva o identificador da marca ao renomear e informa a visibilidade do catálogo', async () => {
  store.listCatalog.mockResolvedValue({ kind: 'brands', items: [first] })
  const user = setup(true)
  await user.click(await screen.findByRole('button', { name: 'Editar Elétrica' }))
  const dialog = within(screen.getByRole('dialog'))
  expect(await dialog.findByText('A marca ficará visível ao ativar o catálogo.')).toBeTruthy()
  const name = dialog.getByLabelText('Nome')
  await user.clear(name)
  await user.type(name, 'Marca de teste')
  expect(dialog.getByText('eletrica')).toBeTruthy()
  await user.click(dialog.getByRole('switch'))
  expect(dialog.getByText('Oculta na loja')).toBeTruthy()
  await user.click(dialog.getByRole('button', { name: 'Salvar' }))
  expect(store.saveItem).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    slug: 'eletrica', name: 'Marca de teste', visible: false,
  }), first)
})
