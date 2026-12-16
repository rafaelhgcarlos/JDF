import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { appRoutes } from './App'

vi.mock('../modules/admin-auth/AdminRoutes', () => {
  throw new TypeError('Failed to fetch dynamically imported module: /assets/AdminRoutes-antigo.js')
})

afterEach(cleanup)

it('oferece recuperação em português quando o módulo administrativo não carrega', async () => {
  render(<RouterProvider router={createMemoryRouter(appRoutes, { initialEntries: ['/admin/configuracoes'] })} />)

  const heading = await screen.findByRole('heading', { name: 'Não foi possível carregar a página' })
  expect(document.activeElement).toBe(heading)
  expect(screen.getByRole('button', { name: 'Recarregar página' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Voltar ao início' }).getAttribute('href')).toBe('/')
  expect(screen.queryByText(/AdminRoutes-antigo/)).toBeNull()
})
