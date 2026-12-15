import { lazy, Suspense } from 'react'
import { Outlet, Route, Routes } from 'react-router'
import { Container } from '@/shared/ui/layout'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { ThemeProvider } from '@/shared/theme/theme-provider'
import { HomePage } from '../modules/institutional/HomePage'
import { NotFoundPage } from './NotFoundPage'

const DesignSystemPage = import.meta.env.DEV ? lazy(() => import('../modules/design-system/DesignSystemPage')) : null

function PublicLayout() {
  return (
    <div className="on-brand flex min-h-dvh flex-col theme-colors">
      <header className="pt-[env(safe-area-inset-top)]">
        <Container className="flex justify-end py-3">
          <ThemeSelector />
        </Container>
      </header>
      <main className="flex flex-1 items-center py-12">
        <Container><Outlet /></Container>
      </main>
    </div>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        {DesignSystemPage && (
          <Route path="/dev/design-system" element={
            <Suspense fallback={<main className="p-6"><p role="status">Carregando Design System…</p></main>}>
              <DesignSystemPage />
            </Suspense>
          } />
        )}
      </Routes>
    </ThemeProvider>
  )
}
