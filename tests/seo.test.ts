// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, it, vi } from 'vitest'
import { handle } from '../functions/worker'
import { site } from '@/app/public-content'
import type { PublicContent } from '@/app/public-content'
import { emptyInstitutional } from '@/modules/institutional/institutional-model'

const { JSDOM } = createRequire(import.meta.url)('jsdom') as { JSDOM: new (html: string, options?: { contentType: string }) => { window: { document: Document } } }
const template = readFileSync('index.html', 'utf8')
const env = { ASSETS: { fetch: async () => new Response(template) } }
const content: PublicContent = {
  settings: { catalogEnabled: false, name: 'Empresa fictícia',
    address: 'Rua: Rua de Teste\nNúmero: 1\nCidade: Guaratinguetá\nEstado: SP',
    hours: 'Segunda-feira: 08:00 às 18:00 (intervalo de 12:00 às 13:00)' },
  institutional: emptyInstitutional(), products: [], banners: [],
  services: [{ id: 'abc', slug: 'instalacao', name: 'Instalação & revisão',
    summary: 'Resumo fictício </script><script>alert(1)</script>', description: '**Descrição publicada**', featured: true, images: [] }],
  portfolio: { entries: [{ id: 'exemplo', title: 'Trabalho fictício', photos: [], description: 'Foto autorizada', serviceId: 'abc', updatedAt: 0 }], hasMore: false },
}
const request = (path: string, data = content, production = true) =>
  handle(new Request(site + path), env, async () => data, production)

it('entrega HTML legível sem executar scripts, com metadados exclusivos e compartilhamento', async () => {
  const titles = new Set<string>()
  const descriptions = new Set<string>()
  const paths = ['/', '/servicos', '/servicos/instalacao', '/sobre', '/contato', '/portfolio']
  for (const path of paths) {
    const response = await request(path + '?utm_source=teste')
    expect(response.status).toBe(200)
    const doc = new JSDOM(await response.text()).window.document
    expect(doc.querySelector('main h1')).not.toBeNull()
    expect(doc.querySelector('main')?.textContent).not.toMatch(/Carregando/)
    expect(doc.querySelector('[hidden][id^="S:"]')).toBeNull()
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(site + path)
    expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(site + path)
    expect(doc.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(site + '/jdf.png')
    expect(doc.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe('summary_large_image')
    expect(doc.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe('/favicon.webp')
    titles.add(doc.title)
    descriptions.add(doc.querySelector('meta[name="description"]')!.getAttribute('content')!)
    if (path === '/portfolio') expect(doc.querySelector('main')?.textContent).toContain('Trabalho fictício')
    if (path === '/servicos/instalacao') {
      expect(doc.querySelector('main strong')?.textContent).toBe('Descrição publicada')
      expect(doc.querySelectorAll('script')).toHaveLength(4)
      const { '@graph': graph } = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)
      expect(graph[0]).toMatchObject({ '@type': 'LocalBusiness', address: { addressLocality: 'Guaratinguetá' } })
      expect(graph[0].openingHoursSpecification).toHaveLength(2)
      expect(graph[0].telephone).toBeUndefined()
      expect(graph[1]).toMatchObject({ '@type': 'Service', name: 'Instalação & revisão' })
      expect(graph[2].itemListElement.map((e: { position: number }) => e.position)).toEqual([1, 2, 3])
    }
  }
  expect(titles.size).toBe(paths.length)
  expect(descriptions.size).toBe(paths.length)
  const png = readFileSync('public/jdf.png')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
})

it('exclui seções desativadas, rotas privadas e páginas inexistentes do sitemap', async () => {
  const data = { ...content, settings: { catalogEnabled: false, sections: { services: false, contact: false } } }
  const xml = await (await request('/sitemap.xml', data)).text()
  const sitemap = new JSDOM(xml, { contentType: 'application/xml' }).window.document
  expect(Array.from(sitemap.querySelectorAll('loc'), (loc) => loc.textContent)).toEqual([site + '/', site + '/portfolio', site + '/sobre'])
  for (const path of ['/admin/login', '/admin', '/admin/categorias', '/admin/marcas', '/dev/design-system', '/servicos/instalacao', '/contato', '/inexistente', '/produtos']) {
    const response = await request(path, data)
    expect(response.status).toBe(path.startsWith('/admin') ? 200 : 404)
    expect(response.headers.get('X-Robots-Tag')).toContain('noindex')
    expect(await response.text()).toContain('noindex')
  }
  expect(await (await request('/robots.txt')).text()).toContain('Sitemap: ' + site + '/sitemap.xml')
  expect(await (await request('/robots.txt', content, false)).text()).toContain('Disallow: /')
  expect((await request('/', content, false)).headers.get('X-Robots-Tag')).toContain('noindex')
})

it('em falha da origem responde 503 e protege o painel de consultas públicas', async () => {
  const read = vi.fn(async () => { throw new Error('Falha de teste') })
  const admin = await handle(new Request(site + '/admin'), env, read, true)
  expect(admin.status).toBe(200)
  expect(read).not.toHaveBeenCalled()
  const failure = await handle(new Request(site + '/servicos'), env, read, true)
  expect(failure.status).toBe(503)
  expect(failure.headers.get('Retry-After')).toBe('30')
  expect(failure.headers.get('X-Robots-Tag')).toContain('noindex')
})
