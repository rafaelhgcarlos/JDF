import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { appRoutes } from './App'

afterEach(cleanup)

function renderAt(path: string) {
  render(
    <RouterProvider router={createMemoryRouter(appRoutes, { initialEntries: [path] })} />,
  )
}

describe('Rotas da JDF', () => {
  it('exibe a página inicial em português', () => {
    renderAt('/')

    expect(screen.getByRole('main')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'JDF Materiais e Serviços Elétricos', level: 1 })).toBeTruthy()
    expect(screen.getByText('Crescendo junto com você!')).toBeTruthy()
  })

  it('permite voltar ao início pelo teclado a partir de uma rota desconhecida', async () => {
    const user = userEvent.setup()
    renderAt('/pagina-inexistente')

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Página não encontrada' }))

    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Voltar ao início' }))
    await user.keyboard('{Enter}')

    const homeHeading = await screen.findByRole('heading', { name: 'JDF Materiais e Serviços Elétricos' })
    expect(document.activeElement).toBe(homeHeading)
  })
})
