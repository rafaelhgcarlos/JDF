import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { ThemeProvider } from './theme-provider'
import { systemThemeQuery, themeStorageKey } from './theme-preference'

function emulateSystemTheme(initialDark: boolean) {
  let dark = initialDark
  const listeners = new Set<() => void>()
  const add = vi.fn((_: string, listener: () => void) => listeners.add(listener))
  const remove = vi.fn((_: string, listener: () => void) => listeners.delete(listener))
  const matchMedia = vi.fn(() => ({
    get matches() { return dark },
    addEventListener: add,
    removeEventListener: remove,
  }))
  vi.stubGlobal('matchMedia', matchMedia)

  return {
    matchMedia,
    add,
    remove,
    listeners,
    change(value: boolean) {
      act(() => {
        dark = value
        listeners.forEach((listener) => listener())
      })
    },
  }
}

function renderSelector() {
  return render(<ThemeProvider><ThemeSelector /></ThemeProvider>)
}

function expectTheme(preference: string, effective: 'light' | 'dark', status: string) {
  expect(screen.getByRole('radio', { name: preference, checked: true })).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe(status)
  expect(document.documentElement.dataset.theme).toBe(effective)
  expect(document.documentElement.style.colorScheme).toBe(effective)
}

beforeEach(() => window.localStorage.clear())

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.localStorage.clear()
  delete document.documentElement.dataset.theme
  document.documentElement.style.removeProperty('color-scheme')
})

describe('Aparência da JDF', () => {
  it('segue o sistema no primeiro acesso e atualiza o tema quando o dispositivo muda', () => {
    const media = emulateSystemTheme(true)
    renderSelector()

    expect(media.matchMedia).toHaveBeenCalledWith(systemThemeQuery)
    expectTheme('Sistema', 'dark', 'Sistema (escuro)')
    expect(window.localStorage.getItem(themeStorageKey)).toBeNull()

    media.change(false)
    expectTheme('Sistema', 'light', 'Sistema (claro)')
  })

  it.each([
    ['light', 'Claro', true],
    ['dark', 'Escuro', false],
  ] as const)('restaura a escolha explícita %s independentemente do dispositivo', (mode, label, systemDark) => {
    const media = emulateSystemTheme(systemDark)
    window.localStorage.setItem(themeStorageKey, mode)
    renderSelector()

    expectTheme(label, mode, label)
    expect(media.add).not.toHaveBeenCalled()
  })

  it('persiste somente a preferência, alterna por teclado e retoma o modo Sistema', async () => {
    const user = userEvent.setup()
    const media = emulateSystemTheme(false)
    const initial = renderSelector()

    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Sistema' }))
    await user.keyboard('{ArrowLeft}')
    expectTheme('Escuro', 'dark', 'Escuro')
    expect(window.localStorage.getItem(themeStorageKey)).toBe('dark')
    expect(media.listeners.size).toBe(0)

    media.change(true)
    media.change(false)
    expectTheme('Escuro', 'dark', 'Escuro')
    initial.unmount()

    renderSelector()
    expectTheme('Escuro', 'dark', 'Escuro')
    await user.click(screen.getByRole('radio', { name: 'Sistema' }))
    expect(window.localStorage.getItem(themeStorageKey)).toBe('system')
    expectTheme('Sistema', 'light', 'Sistema (claro)')
    media.change(true)
    expectTheme('Sistema', 'dark', 'Sistema (escuro)')
    expect(window.localStorage.getItem(themeStorageKey)).toBe('system')
  })

  it('remove a assinatura ao escolher um modo explícito e ao desmontar o provedor', async () => {
    const user = userEvent.setup()
    const media = emulateSystemTheme(true)
    const { unmount } = renderSelector()

    expect(media.listeners.size).toBe(1)
    await user.click(screen.getByRole('radio', { name: 'Claro' }))
    expect(media.remove).toHaveBeenCalledWith('change', media.add.mock.calls[0]?.[1])
    expect(media.listeners.size).toBe(0)
    await user.click(screen.getByRole('radio', { name: 'Sistema' }))
    expect(media.listeners.size).toBe(1)

    unmount()
    expect(media.remove).toHaveBeenCalledWith('change', media.add.mock.calls[1]?.[1])
    expect(media.listeners.size).toBe(0)
    expect(document.documentElement.hasAttribute('data-theme-ready')).toBe(false)
  })

  it('usa o Sistema quando a preferência armazenada não é reconhecida', () => {
    emulateSystemTheme(true)
    window.localStorage.setItem(themeStorageKey, 'sepia')

    renderSelector()

    expectTheme('Sistema', 'dark', 'Sistema (escuro)')
  })

  it('permite escolher em memória quando localStorage e matchMedia estão indisponíveis', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('matchMedia', undefined)
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Acesso bloqueado', 'SecurityError')
    })

    renderSelector()
    expectTheme('Sistema', 'light', 'Sistema (claro)')

    await user.click(screen.getByRole('radio', { name: 'Escuro' }))
    expectTheme('Escuro', 'dark', 'Escuro')
    await user.click(screen.getByRole('radio', { name: 'Sistema' }))
    expectTheme('Sistema', 'light', 'Sistema (claro)')
  })

  it('mantém a troca em memória quando o navegador impede somente a gravação', async () => {
    const user = userEvent.setup()
    emulateSystemTheme(false)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Sem espaço', 'QuotaExceededError')
    })

    renderSelector()
    await user.click(screen.getByRole('radio', { name: 'Escuro' }))

    expectTheme('Escuro', 'dark', 'Escuro')
    expect(window.localStorage.getItem(themeStorageKey)).toBeNull()
  })
})
