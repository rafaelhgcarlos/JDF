import { useState } from 'react'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, RouterProvider } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { UnsavedChangesProvider, useConfirmAdminLeave, useUnsavedChanges } from './unsaved-changes'

afterEach(cleanup)

function Editor({ onSave, onLogOut }: { onSave?: (value: string) => Promise<void>; onLogOut: () => void }) {
  const [text, setText] = useState('')
  const [saved, setSaved] = useState('')
  const confirmLeave = useConfirmAdminLeave()
  useUnsavedChanges(text !== saved, onSave && (async () => {
    await onSave(text)
    setSaved(text)
  }))
  return (
    <>
      <label>Nome <input value={text} onChange={(event) => setText(event.target.value)} /></label>
      <Link to="/">Ver loja</Link>
      <button type="button" onClick={() => confirmLeave(onLogOut)}>Encerrar sessão</button>
    </>
  )
}

function open(onSave?: (value: string) => Promise<void>, onLogOut = vi.fn()) {
  const router = createMemoryRouter([
    { path: '/', element: <h1>Loja</h1> },
    { path: '/admin/editar', element: <UnsavedChangesProvider><Editor onSave={onSave} onLogOut={onLogOut} /></UnsavedChangesProvider> },
  ], { initialEntries: ['/', '/admin/editar'] })
  render(<RouterProvider router={router} />)
  return { router, onLogOut }
}

it('bloqueia Voltar do histórico, mantém a edição ao cancelar e salva antes de prosseguir', async () => {
  const user = userEvent.setup()
  const save = vi.fn(async () => {})
  const { router } = open(save)
  const input = screen.getByRole('textbox', { name: 'Nome' })
  await user.type(input, 'JDF')
  await act(async () => { await router.navigate(-1) })

  const dialog = await screen.findByRole('alertdialog', { name: 'Alterações não salvas' })
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Voltar à edição' }))
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(document.activeElement).toBe(input)
  expect(input).toHaveProperty('value', 'JDF')
  expect(router.state.location.pathname).toBe('/admin/editar')

  await act(async () => { await router.navigate(-1) })
  await user.click(await screen.findByRole('button', { name: 'Salvar e sair' }))
  await screen.findByRole('heading', { name: 'Loja' })
  expect(save).toHaveBeenCalledExactlyOnceWith('JDF')
})

it('preserva os dados após falha ao salvar e permite tentar de novo', async () => {
  const user = userEvent.setup()
  const save = vi.fn(async () => {}).mockRejectedValueOnce(new Error('offline'))
  const { router } = open(save)
  const input = screen.getByRole('textbox', { name: 'Nome' })
  await user.type(input, 'Rascunho')
  await user.click(screen.getByRole('link', { name: 'Ver loja' }))
  await user.click(await screen.findByRole('button', { name: 'Salvar e sair' }))

  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Não foi possível salvar. Suas alterações continuam nesta página.')
  expect(router.state.location.pathname).toBe('/admin/editar')
  expect(input).toHaveProperty('value', 'Rascunho')
  await user.click(screen.getByRole('button', { name: 'Salvar e sair' }))
  await screen.findByRole('heading', { name: 'Loja' })
  expect(save).toHaveBeenCalledTimes(2)
})

it('avisa no recarregamento apenas enquanto há edição e pede confirmação antes de encerrar sessão', async () => {
  const user = userEvent.setup()
  const { onLogOut } = open()
  const unload = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

  expect(unload()).toBe(true)
  const input = screen.getByRole('textbox', { name: 'Nome' })
  await user.type(input, 'A')
  expect(unload()).toBe(false)
  await user.clear(input)
  expect(unload()).toBe(true)

  await user.type(input, 'B')
  await user.click(screen.getByRole('button', { name: 'Encerrar sessão' }))
  expect(onLogOut).not.toHaveBeenCalled()
  expect(screen.queryByRole('button', { name: 'Salvar e sair' })).toBeNull()
  await user.click(await screen.findByRole('button', { name: 'Descartar e sair' }))
  expect(onLogOut).toHaveBeenCalledTimes(1)
})
