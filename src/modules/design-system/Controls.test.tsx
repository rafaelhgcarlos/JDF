import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FormsDemo } from './Controls'

beforeEach(() => {
  // O jsdom não calcula layout. O Radix observa o tamanho dos controles no formulário.
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('valida o exemplo de formulário e permite corrigir o e-mail inválido', async () => {
  const user = userEvent.setup()
  render(<FormsDemo />)

  const email = screen.getByRole('textbox', { name: 'E-mail (obrigatório)' })
  const submit = screen.getByRole('button', { name: 'Validar formulário' })
  await user.click(submit)
  expect(document.activeElement).toBe(email)
  expect(screen.getByRole('alert').textContent).toBe('Informe um e-mail válido.')

  await user.clear(email)
  await user.type(email, 'marina@exemplo.com')
  await user.click(submit)

  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('status').textContent).toBe('Formato de e-mail válido.')
})
