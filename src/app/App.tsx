import { lazy, Suspense } from 'react'
import { createRoutesFromElements, Outlet, Route } from 'react-router'
import { ThemeProvider } from '@/shared/theme/theme-provider'
import { HomePage } from '../modules/institutional/HomePage'
import { PublicLayout } from '../modules/institutional/PublicLayout'
import { PublicSectionPage } from '../modules/institutional/PublicSectionPage'
import { PublicMenuEntryPage } from '../modules/institutional/PublicMenuEntryPage'
import { publicRoutes } from '../modules/institutional/public-navigation'
import { NotFoundPage } from './NotFoundPage'
import { RouteErrorPage, RouteModuleLoadError } from './RouteErrorPage'

const DesignSystemPage = import.meta.env.DEV ? lazy(() => import('../modules/design-system/DesignSystemPage')) : null
const AdminRoutes = lazy(() => import('../modules/admin-auth/AdminRoutes').catch((error: unknown) => {
  throw new RouteModuleLoadError(error)
}))

export const appRoutes = createRoutesFromElements(
  <Route element={<ThemeProvider><Outlet /></ThemeProvider>} errorElement={<RouteErrorPage />}>
    <Route path="/admin/*" element={(
      <Suspense fallback={<main className="grid min-h-dvh place-items-center p-6"><p role="status">Preparando o acesso administrativo…</p></main>}>
        <AdminRoutes />
      </Suspense>
    )} />
    <Route element={<PublicLayout />}>
      <Route index element={<HomePage />} />
      {publicRoutes.filter(({ id }) => id !== 'home').map((route) => <Route key={route.id} path={route.path} element={<PublicSectionPage route={route} />} />)}
      <Route path="/categorias/:slug" element={<PublicMenuEntryPage kind="products" />} />
      <Route path="/servicos/:slug" element={<PublicMenuEntryPage kind="services" />} />
      <Route path="*" element={<NotFoundPage neutral />} />
    </Route>
    {DesignSystemPage && (
      <Route path="/dev/design-system" element={
        <Suspense fallback={<main className="p-6"><p role="status">Carregando Design System…</p></main>}>
          <DesignSystemPage />
        </Suspense>
      } />
    )}
  </Route>,
)
