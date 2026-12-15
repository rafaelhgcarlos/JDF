import { Route, Routes } from 'react-router'
import { HomePage } from '../modules/institutional/HomePage'
import { NotFoundPage } from './NotFoundPage'

export function App() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl items-center px-6 py-12 sm:px-12">
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
  )
}
