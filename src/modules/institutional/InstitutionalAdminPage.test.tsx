import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { emptyInstitutional } from './institutional-model'
import { InstitutionalAdminPage } from './InstitutionalAdminPage'

const { readInstitutional, saveInstitutional } = vi.hoisted(() => ({ readInstitutional: vi.fn(), saveInstitutional: vi.fn() }))
vi.mock('./institutional-store', () => ({ readInstitutional, saveInstitutional, InstitutionalConflict: class extends Error {} }))
vi.mock('@/modules/company-settings/settings-store', () => ({ readSettings: async () => ({ catalogEnabled: false, sections: { banners: false, portfolio: false } }) }))
vi.mock('./public-menu-store', () => ({ listPublishedServices: async () => [] }))
vi.mock('@/modules/admin-auth/admin-auth-context', () => ({ useAdminAuth: () => ({ state: { kind: 'authorized', identity: { uid: 'admin-ficticio' } } }) }))
vi.mock('@/modules/admin-panel/unsaved-changes', () => ({ useUnsavedChanges: () => {} }))
vi.mock('@/shared/ui/image-uploader', () => ({ ImageUploader: () => <div>Envio de imagem</div> }))

afterEach(() => { cleanup(); vi.resetAllMocks() })

it('edita, reordena, pré-visualiza, salva rascunho e publica mediante confirmação', async () => {
  readInstitutional.mockResolvedValue(null)
  saveInstitutional.mockImplementation(async (content, _revision, publish) => ({ content, revision: publish ? 'publicada' : 'rascunho' }))
  const user = userEvent.setup()
  render(<MemoryRouter><InstitutionalAdminPage /></MemoryRouter>)
  await user.selectOptions(await screen.findByRole('combobox', { name: 'Seção para editar' }), 'purpose')
  await user.type(screen.getByRole('textbox', { name: 'Missão' }), 'Missão fictícia')
  await user.click(screen.getByRole('button', { name: 'Mover seção selecionada para cima' }))
  await user.click(screen.getByRole('button', { name: 'Pré-visualizar' }))
  expect(await screen.findByText('Missão fictícia')).toBeTruthy()
  expect(saveInstitutional).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
  await screen.findByText('Rascunho salvo.')
  expect(saveInstitutional.mock.calls[0]?.[0].order[2]).toBe('purpose')
  expect(saveInstitutional.mock.calls[0]?.[2]).toBe(false)
  await user.click(screen.getByRole('button', { name: 'Publicar' }))
  const dialog = within(screen.getByRole('alertdialog'))
  await user.click(dialog.getByRole('button', { name: 'Confirmar publicação' }))
  await screen.findByText('Apresentação publicada.')
  expect(saveInstitutional.mock.calls[1]?.slice(1)).toEqual(['rascunho', true])
})

it('mantém os campos editados quando salvar falha', async () => {
  readInstitutional.mockResolvedValue({ content: emptyInstitutional(), revision: 'ficticia' })
  saveInstitutional.mockRejectedValue(new Error('Falha fictícia'))
  const user = userEvent.setup()
  render(<MemoryRouter><InstitutionalAdminPage /></MemoryRouter>)
  const title = await screen.findByRole('textbox', { name: 'Título personalizado' })
  await user.type(title, 'Título fictício')
  await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
  await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
  expect((title as HTMLInputElement).value).toBe('Título fictício')
})
