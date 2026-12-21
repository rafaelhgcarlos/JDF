import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { LoadingState } from '@/shared/ui/feedback'
import { BannerList } from './BannerList'

const BannerEditorPage = lazy(() => import('./BannerEditor').then(({ BannerEditorPage }) => ({ default: BannerEditorPage })))

export function BannersPage() {
  return <Suspense fallback={<LoadingState title="Abrindo editor de banners…" />}>
    <Routes>
      <Route index element={<BannerList />} />
      <Route path="novo" element={<BannerEditorPage />} />
      <Route path=":id" element={<BannerEditorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
}
