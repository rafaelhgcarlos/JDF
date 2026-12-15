export const themeStorageKey = 'jdf:theme'
export const systemThemeQuery = '(prefers-color-scheme: dark)'

export type Theme = 'light' | 'dark'
export type ThemePreference = Theme | 'system'

export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(themeStorageKey)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // A preferência continua disponível na sessão quando o armazenamento é bloqueado.
  }
  return 'system'
}

export function saveThemePreference(preference: ThemePreference) {
  try {
    window.localStorage.setItem(themeStorageKey, preference)
  } catch {
    // A troca já foi registrada na memória pelo provedor.
  }
}

function getSystemMedia() {
  try {
    return window.matchMedia?.(systemThemeQuery)
  } catch {
    return undefined
  }
}

export function getLightTheme(): Theme {
  return 'light'
}

export function getSystemTheme(): Theme {
  return getSystemMedia()?.matches ? 'dark' : 'light'
}

export function subscribeToSystemTheme(onChange: () => void) {
  const media = getSystemMedia()
  if (media?.addEventListener && media.removeEventListener) {
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }
  if (media?.addListener && media.removeListener) {
    media.addListener(onChange)
    return () => media.removeListener(onChange)
  }
  return ignoreSystemTheme()
}

export function ignoreSystemTheme() {
  return () => {}
}
