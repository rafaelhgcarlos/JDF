import { renderToStaticMarkup } from 'react-dom/server'
import { preparePublicModules } from '@/app/public-lazy'
import { StaticRouter, useRoutes } from 'react-router'
import { appRoutes } from '@/app/App'
import { InitialContent, site } from '@/app/public-content'
import type { PublicContent } from '@/app/public-content'
import { pageFor, publicPages, safeJson, Seo } from '@/app/seo'
import { publicReader } from './public-data'
import { onRequest as upload } from './api/images'

type Env = Parameters<typeof upload>[0]['env'] & { ASSETS: { fetch(request: Request): Promise<Response> } }

function Routes() {
  return useRoutes(appRoutes)
}

export async function renderPage(template: string, url: URL, content: PublicContent, index: boolean) {
  const page = pageFor(content, url)
  const head = renderToStaticMarkup(<Seo page={page} content={content} index={index} />)
  await preparePublicModules()
  const html = renderToStaticMarkup(
    <InitialContent.Provider value={content}>
      <StaticRouter location={url.pathname + url.search}><Routes /></StaticRouter>
    </InitialContent.Provider>,
  )
  const data = '<script id="jdf-content" type="application/json">' + safeJson(content) + '</script>'
  if (!template.includes('<div id="root"></div>') || !template.includes('<meta name="robots"')) throw new Error('Template inválido.')
  return template.replace(/<meta name="robots"[^>]*>\s*<title>[^<]*<\/title>/, () => head)
    .replace('<div id="root"></div>', () => '<div id="root">' + html + '</div>' + data)
}

export function sitemap(content: PublicContent) {
  const entries = publicPages(content).filter(({ indexable }) => indexable)
    .map(({ path }) => '<url><loc>' + site + path.replaceAll('&', '&amp;') + '</loc></url>')
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.join('\n') + '\n</urlset>'
}

function privatePath(path: string) {
  return /^\/admin(?:\/(?:login|recuperar-senha|acesso-negado|configuracoes|institucional|categorias|marcas|(?:servicos|portfolio|banners)(?:\/[^/]+)?))?$/i.test(path)
}

export async function handle(request: Request, env: Env, read: ReturnType<typeof publicReader>, production: boolean) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/\/+$/, '') || '/'
  if (path === '/api/images') return upload({ request, env })
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 })
  const headers = new Headers({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' })
  const respond = (body: string, status: number, type = 'text/html', index = false) => {
    headers.set('Content-Type', type + '; charset=utf-8')
    if (index) headers.delete('X-Robots-Tag')
    return new Response(request.method === 'HEAD' ? null : body, { status, headers })
  }
  if (path === '/robots.txt') {
    const rules = production ? 'Allow: /\nDisallow: /api/\nSitemap: ' + site + '/sitemap.xml' : 'Disallow: /'
    return respond('User-agent: *\n' + rules + '\n', 200, 'text/plain', production)
  }
  if (path === '/index.html') return Response.redirect(url.origin + '/' + url.search, 301)
  if (path.startsWith('/api/') || path.startsWith('/.cache/') || path === '/_worker.js') return respond('Página não encontrada', 404, 'text/plain')
  try {
    if (path === '/sitemap.xml') return respond(sitemap(await read(url)), 200, 'application/xml', production)
    const asset = await env.ASSETS.fetch(new Request(url.origin + '/'))
    if (!asset.ok) throw new Error('Template indisponível.')
    for (const key of ['X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'X-Frame-Options', 'Content-Security-Policy']) {
      const value = asset.headers.get(key)
      if (value) headers.set(key, value)
    }
    const template = await asset.text()
    if (privatePath(path)) {
      headers.set('Cache-Control', 'private, no-store')
      return respond(template, 200)
    }
    const content = await read(url)
    const page = pageFor(content, url)
    const index = production && Boolean(page?.indexable)
    return respond(await renderPage(template, url, content, index), page ? 200 : 404, 'text/html', index)
  } catch {
    headers.set('Retry-After', '30')
    return respond('Serviço temporariamente indisponível. Tente novamente em instantes.', 503, 'text/plain')
  }
}

export default {
  fetch(request: Request, env: Env) {
    const project = import.meta.env.VITE_FIREBASE_PROJECT_ID
    const production = new URL(request.url).origin === site && Boolean(project)
    const base = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(project ?? '') + '/databases/(default)/documents'
    const read = production ? publicReader(base, (caches as CacheStorage & { default: Cache }).default)
      : async () => ({ settings: null, services: [], products: [], banners: [], portfolio: { entries: [], hasMore: false } })
    return handle(request, env, read, production)
  },
}
