import { publicLazy } from '@/app/public-lazy'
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
import { LoadingState } from '@/shared/ui/feedback'

const DesignSystemPage = import.meta.env.DEV ? lazy(() => import('../modules/design-system/DesignSystemPage')) : null
const AdminRoutes = import.meta.env.SSR ? null : lazy(() => import('../modules/admin-auth/AdminRoutes').catch((error: unknown) => {
  throw new RouteModuleLoadError(error)
}))
const PublicServicesPage = publicLazy(() => import('../modules/services/PublicServicesPage')
  .then(({ PublicServicesPage }) => PublicServicesPage)
  .catch((error: unknown) => { throw new RouteModuleLoadError(error) }))
const PublicPortfolioPage = publicLazy(() => import('../modules/portfolio/PublicPortfolioPage')
  .then(({ PublicPortfolioPage }) => PublicPortfolioPage)
  .catch((error: unknown) => { throw new RouteModuleLoadError(error) }))

function ServicesRoute() {
  return <Suspense fallback={<LoadingState title="Carregando serviços…" />}><PublicServicesPage /></Suspense>
}

export const appRoutes = createRoutesFromElements(
  <Route element={<ThemeProvider><Outlet /></ThemeProvider>} errorElement={<RouteErrorPage />}>
    {AdminRoutes && <Route path="/admin/*" element={(
      <Suspense fallback={<main className="grid min-h-dvh place-items-center p-6"><p role="status">Preparando o acesso administrativo…</p></main>}>
        <AdminRoutes />
      </Suspense>
    )} />}
    <Route element={<PublicLayout />}>
      <Route index element={<HomePage />} />
      {publicRoutes.filter(({ id }) => id !== 'home' && id !== 'services' && id !== 'portfolio').map((route) => <Route key={route.id} path={route.path} element={<PublicSectionPage route={route} />} />)}
      <Route path="/servicos" element={<ServicesRoute />} />
      <Route path="/servicos/:slug" element={<ServicesRoute />} />
      <Route path="/portfolio" element={<Suspense fallback={<LoadingState title="Carregando portfólio…" />}><PublicPortfolioPage /></Suspense>} />
      <Route path="/categorias/:slug" element={<PublicMenuEntryPage kind="products" />} />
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
