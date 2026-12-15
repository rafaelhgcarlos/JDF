import { lazy, Suspense } from 'react'
import { Outlet, Route, Routes } from 'react-router'
import { Container } from '@/shared/ui/layout'
import { HomePage } from '../modules/institutional/HomePage'
import { NotFoundPage } from './NotFoundPage'

const DesignSystemPage = import.meta.env.DEV ? lazy(() => import('../modules/design-system/DesignSystemPage')) : null

function PublicLayout() {
  return (
    <main className="on-brand flex min-h-dvh items-center py-12">
      <Container><Outlet /></Container>
    </main>
  )
}

export function App() {
  return (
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
  )
}
