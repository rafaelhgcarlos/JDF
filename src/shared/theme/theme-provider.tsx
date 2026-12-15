import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { ThemeContext } from './theme-context'
import { getLightTheme, getSystemTheme, ignoreSystemTheme, readThemePreference, saveThemePreference, subscribeToSystemTheme } from './theme-preference'
import type { ThemePreference } from './theme-preference'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readThemePreference)
  const followsSystem = preference === 'system'
  const systemTheme = useSyncExternalStore(
    followsSystem ? subscribeToSystemTheme : ignoreSystemTheme,
    followsSystem ? getSystemTheme : getLightTheme,
    getLightTheme,
  )
  const resolvedTheme = followsSystem ? systemTheme : preference

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme-ready', '')
    return () => root.removeAttribute('data-theme-ready')
  }, [])

  function updatePreference(next: ThemePreference) {
    setPreference(next)
    saveThemePreference(next)
  }

  return (
    <ThemeContext.Provider value={{ preference, resolvedTheme, setPreference: updatePreference }}>
      {children}
    </ThemeContext.Provider>
  )
}
