import { site } from '@/app/public-content'
import { publicNavigation, menuEntry } from '@/modules/institutional/public-navigation'
import { emptyInstitutional, readPublication } from '@/modules/institutional/institutional-model'
import { publicService } from '@/modules/services/public-service-model'
import { PORTFOLIO_PAGE_SIZE, publicPortfolioWork } from '@/modules/portfolio/public-portfolio-model'
import type { PublicContent } from '@/app/public-content'
import type { PublicBanner } from '@/modules/banners/banner-model'
import type { SettingsValues } from '@/modules/company-settings/settings-model'

type Value = {
  stringValue?: string
  booleanValue?: boolean
  integerValue?: string
  timestampValue?: string
  mapValue?: { fields?: Fields }
  arrayValue?: { values?: Value[] }
}
type Fields = Record<string, Value>
type Document = { name: string; fields: Fields; updateTime: string }
type Row = { id: string; data: Record<string, unknown> }

function decode(value: Value): unknown {
  if (value.mapValue) return fields(value.mapValue.fields)
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(decode)
  if (value.timestampValue) return Date.parse(value.timestampValue)
  if (value.integerValue !== undefined) return Number(value.integerValue)
  return value.stringValue ?? value.booleanValue
}

function fields(data: Fields = {}) {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, decode(value)]))
}

function documentRow(document: Document): Row {
  return { id: document.name.split('/').at(-1)!, data: fields(document.fields) }
}

// O REST usa as mesmas regras de um visitante. Nenhum token do painel é encaminhado.
export function publicDatabase(base: string) {
  async function get(path: string) {
    const response = await fetch(base + '/' + path, { signal: AbortSignal.timeout(5000) })
    if (response.status === 404) return null
    if (!response.ok) throw new Error('Falha na leitura pública.')
    return await response.json() as Document
  }

  async function query(collectionId: string, limit = 50) {
    const filters = [
      { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'PUBLISHED' } },
      { field: { fieldPath: 'active' }, op: 'EQUAL', value: { booleanValue: true } },
    ]
    const portfolio = collectionId === 'portfolio'
    if (portfolio) filters.push({ field: { fieldPath: 'authorized' }, op: 'EQUAL', value: { booleanValue: true } })
    const direction = portfolio ? 'DESCENDING' : 'ASCENDING'
    const orderBy = (portfolio ? ['createdAt', '__name__'] : ['__name__']).map((fieldPath) => ({ field: { fieldPath }, direction }))
    const results: Row[] = []
    let startAt
    for (;;) {
      const response = await fetch(base + ':runQuery', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ structuredQuery: {
          from: [{ collectionId }], where: { compositeFilter: { op: 'AND', filters: filters.map((fieldFilter) => ({ fieldFilter })) } },
          limit, orderBy, startAt,
        } }),
      })
      if (!response.ok) throw new Error('Falha na consulta pública.')
      const rows = await response.json() as { document?: Document }[]
      const documents = rows.flatMap(({ document }) => document ? [document] : [])
      results.push(...documents.map(documentRow))
      if (portfolio || documents.length < limit) return results
      startAt = { before: false, values: [{ referenceValue: documents.at(-1)!.name }] }
    }
  }

  async function menu(): Promise<PublicContent> {
    const record = await get('settings/public')
    const settings = record ? fields(record.fields) as SettingsValues : null
    if (settings?.sections?.contact === false) {
      delete settings.phone
      delete settings.whatsapp
      delete settings.address
      delete settings.mapUrl
      delete settings.hours
      delete settings.socialLinks
    }
    const links = publicNavigation({ kind: 'ready', settings })
    const [services, categories] = await Promise.all([
      links.some(({ id }) => id === 'services') ? query('services') : [],
      settings?.catalogEnabled ? query('categories') : [],
    ])
    return {
      settings,
      services: services.flatMap(({ id, data }) => publicService(id, data) ?? [])
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR') || a.slug.localeCompare(b.slug)),
      products: categories.sort((a, b) => Number(a.data.order ?? 0) - Number(b.data.order ?? 0) ||
        String(a.data.name).localeCompare(String(b.data.name), 'pt-BR'))
        .flatMap(({ data }) => menuEntry('products', data.name, data.slug) ?? []),
    }
  }

  async function institutional() {
    const response = await fetch(base + '/institutional/public/parts?pageSize=3', { signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error('Falha na leitura institucional.')
    const { documents = [] } = await response.json() as { documents?: Document[] }
    return readPublication(documents.map(({ fields: data }) => fields(data)))?.content ?? emptyInstitutional()
  }

  async function portfolio() {
    const results = await query('portfolio', PORTFOLIO_PAGE_SIZE + 1)
    const page = results.slice(0, PORTFOLIO_PAGE_SIZE)
    const last = page.at(-1)
    return {
      entries: page.flatMap(({ id, data }) => publicPortfolioWork(id, data) ?? []),
      hasMore: results.length > PORTFOLIO_PAGE_SIZE,
      cursor: last && typeof last.data.createdAt === 'number' ? { createdAt: last.data.createdAt, id: last.id } : undefined,
    }
  }

  async function work(id: string) {
    if (!id || id.includes('/') || id === '.' || id === '..' || new TextEncoder().encode(id).length > 1500) return null
    const response = await fetch(base + '/portfolio/' + encodeURIComponent(id), { signal: AbortSignal.timeout(5000) })
    if (response.status === 403 || response.status === 404) return null
    if (!response.ok) throw new Error('Falha na leitura do trabalho.')
    const document = await response.json() as Document
    return publicPortfolioWork(id, fields(document.fields))
  }

  return {
    revision: async () => (await get('settings/revision'))?.updateTime ?? 'initial',
    menu, portfolio, institutional, work,
    banners: async () => (await query('banners')).map(({ id, data }) => ({ ...data, id }) as PublicBanner),
  }
}

type CacheStore = Pick<Cache, 'match' | 'put'>
export function publicReader(base: string, cache?: CacheStore) {
  const db = publicDatabase(base)
  const prefix = site + '/.cache/' + encodeURIComponent(base) + '/'
  async function cached<T>(key: string, seconds: number, read: () => Promise<T>): Promise<T> {
    const request = new Request(prefix + key)
    const entry = await cache?.match(request)
    if (entry) return await entry.json() as T
    const value = await read()
    await cache?.put(request, Response.json(value, { headers: { 'Cache-Control': 'public, max-age=' + seconds } }))
    return value
  }

  return async (url: URL) => {
    const revision = await cached('revision', 30, db.revision)
    const load = <T>(key: string, read: () => Promise<T>) => cached(revision + '/' + key, 300, read)
    const content = { ...await load('menu', db.menu) }
    const path = url.pathname.replace(/\/+$/, '') || '/'
    const home = path === '/'
    const about = path === '/sobre'
    const sections = content.settings?.sections
    if (about) content.institutional = await load('institutional', db.institutional)
    const showBanners = home || about && content.institutional?.sections.cover.visible && !content.institutional.sections.cover.image
    const showPortfolio = home || about && content.institutional?.sections.projects.visible || path === '/portfolio'
    const id = path === '/portfolio' ? url.searchParams.get('trabalho') : null
    await Promise.all([
      showBanners && sections?.banners !== false && load('banners', db.banners).then((banners) => { content.banners = banners }),
      showPortfolio && sections?.portfolio !== false && load('portfolio', db.portfolio).then(async (page) => {
        if (id === null) content.portfolio = home || about ? { entries: page.entries.slice(0, 3), hasMore: false } : page
        else content.work = page.entries.find((work) => work.id === id) ?? await load('work/' + encodeURIComponent(id), () => db.work(id))
      }),
    ])
    return content
  }
}
