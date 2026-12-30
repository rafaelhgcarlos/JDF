import { InitialContent } from './app/public-content'
import type { PublicContent } from './app/public-content'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { appRoutes } from './app/App'
import './app/styles.css'
import './modules/services/public-services.css'
import './modules/portfolio/public-portfolio.css'
import './modules/institutional/institutional-presentation.css'
import './shared/ui/before-after.css'

const data = document.getElementById('jdf-content')
const initial = data?.textContent ? JSON.parse(data.textContent) as PublicContent : undefined

// React 19 controla o cabeçalho durante a navegação no cliente.
if (initial) {
  document.head.querySelectorAll('title, meta[name="robots"], meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], script[type="application/ld+json"]')
    .forEach((tag) => tag.remove())
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <InitialContent.Provider value={initial}>
      <RouterProvider router={createBrowserRouter(appRoutes)} />
    </InitialContent.Provider>
  </StrictMode>,
)
