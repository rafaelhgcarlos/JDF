import { createContext, useContext } from 'react'
import type { Theme, ThemePreference } from './theme-preference'

type ThemeContextValue = {
  preference: ThemePreference
  resolvedTheme: Theme
  setPreference: (preference: ThemePreference) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme() {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useTheme precisa de um ThemeProvider.')
  return theme
}
