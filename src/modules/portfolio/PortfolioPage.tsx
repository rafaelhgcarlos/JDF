import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { LoadingState } from '@/shared/ui/feedback'
import { PortfolioList } from './PortfolioList'

const PortfolioEditorPage = lazy(() => import('./PortfolioEditor').then(({ PortfolioEditorPage }) => ({ default: PortfolioEditorPage })))

export function PortfolioPage() {
  return <Suspense fallback={<LoadingState title="Abrindo editor do portfólio…" />}>
    <Routes>
      <Route index element={<PortfolioList />} />
      <Route path="novo" element={<PortfolioEditorPage />} />
      <Route path=":id" element={<PortfolioEditorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
}
