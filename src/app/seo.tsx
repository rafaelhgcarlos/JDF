import { useLocation } from 'react-router'
import { parseHours } from '@/modules/company-settings/business-hours'
import { parseLabeledAddress } from '@/modules/company-settings/settings-links'
import { publicContact, publicNavigation } from '@/modules/institutional/public-navigation'
import { serviceMenuEntry } from '@/modules/services/public-service-model'
import { site } from './public-content'
import type { PublicContent } from './public-content'

const image = site + '/jdf.png'
const brand = 'JDF Materiais e Serviços Elétricos'
const area = 'Guaratinguetá e região'
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function safeJson(value: unknown) {
  return JSON.stringify(value).replaceAll('<', '\\u003c')
}

export function publicPages(content: PublicContent) {
  const routes = publicNavigation({ kind: 'ready', settings: content.settings })
  const name = content.settings?.name?.trim() || brand
  const description = content.settings?.description?.trim()
  const texts = {
    home: description || `Conheça a JDF em ${area}. Encontre materiais elétricos, hidráulicos, ferragens e serviços para seu projeto.`,
    about: `Conheça a história e as especialidades da ${name} em Guaratinguetá.`,
    contact: `Veja os canais de atendimento da ${name} em Guaratinguetá e saiba como falar com a equipe.`,
    portfolio: `Explore o portfólio da ${name} e veja os detalhes dos trabalhos realizados.`,
    services: `Conheça os serviços elétricos da ${name} em ${area} e consulte a equipe sobre seu projeto.`,
    products: `Consulte as categorias de materiais da ${name}.`,
  }
  const pages: Page[] = routes.map(({ path, title, id }) => ({
    path, label: title, title: id === 'home' ? `${name} em Guaratinguetá` : `${title} | ${name}`,
    description: texts[id], indexable: id !== 'products',
  }))
  if (routes.some(({ id }) => id === 'services')) {
    const counts = new Map<string, number>()
    for (const { name } of content.services) counts.set(name, (counts.get(name) ?? 0) + 1)
    for (const service of content.services) {
      const { href, label } = serviceMenuEntry(service)
      const duplicate = (counts.get(label) ?? 0) > 1
      const qualifier = duplicate ? ` (${service.slug})` : ''
      pages.push({
        path: href, label, title: `${label}${qualifier} | ${name}`,
        description: `${label}${qualifier} na JDF. ${service.summary || 'Conheça o serviço e consulte a equipe em Guaratinguetá.'}`,
        indexable: true,
      })
    }
  }
  if (routes.some(({ id }) => id === 'products')) {
    for (const { href, label } of content.products) {
      pages.push({ path: href, label, title: `${label} | ${name}`, description: `Consulte a categoria ${label} da JDF.`, indexable: false })
    }
  }
  if (content.work && routes.some(({ id }) => id === 'portfolio')) {
    const { id, title, description } = content.work
    pages.push({ path: '/portfolio?' + new URLSearchParams({ trabalho: id }), label: title,
      title: `${title} | Portfólio da JDF`, description: `${title}. ${description || 'Conheça este trabalho da JDF.'}`, indexable: true })
  }
  return pages
}

export function pageFor(content: PublicContent, location: URL) {
  const path = location.pathname.replace(/\/+$/, '') || '/'
  const id = location.searchParams.get('trabalho')
  const key = path === '/portfolio' && id !== null ? path + '?' + new URLSearchParams({ trabalho: id }) : path
  return publicPages(content).find((page) => page.path === key)
}

function business(content: PublicContent) {
  const { settings } = content
  const contact = publicContact({ kind: 'ready', settings })
  const address = contact.address && parseLabeledAddress(settings?.address ?? '')
  const week = parseHours(contact.hours ?? '')
  const hours = week?.flatMap((day, index) => {
    if (day.status !== 'open') return []
    const intervals = day.lunch ? [[day.opens, day.lunchStart], [day.lunchEnd, day.closes]] : [[day.opens, day.closes]]
    return intervals.map(([opens, closes]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: weekdays[index], opens, closes }))
  })
  const profiles = [contact.instagram, contact.facebook].filter(Boolean)
  return {
    '@type': 'LocalBusiness', '@id': site + '/#jdf', name: settings?.name?.trim() || brand,
    url: site + '/', image, areaServed: area, telephone: contact.phone?.href.slice(4),
    sameAs: profiles.length ? profiles : undefined, hasMap: contact.mapHref,
    openingHoursSpecification: hours?.length ? hours : undefined,
    address: address && (address.city || address.street) ? {
      '@type': 'PostalAddress', addressCountry: 'BR', addressRegion: address.state || undefined,
      addressLocality: address.city || undefined, postalCode: address.cep || undefined,
      streetAddress: [address.street, address.number, address.extra, address.neighborhood].filter(Boolean).join(', ') || undefined,
    } : undefined,
  }
}

type Page = { path: string; label: string; title: string; description: string; indexable: boolean }

function structuredData(page: Page, content: PublicContent) {
  const graph: object[] = [business(content)]
  const service = content.services.find((item) => serviceMenuEntry(item).href === page.path)
  if (service) graph.push({
    '@type': 'Service', name: service.name, description: service.summary || undefined, url: site + page.path,
    provider: { '@id': site + '/#jdf' }, areaServed: area, image: service.images[0]?.url,
  })
  if (page.path !== '/') {
    const trail = [{ label: 'Início', path: '/' }]
    if (service) trail.push({ label: 'Serviços', path: '/servicos' })
    if (content.work) trail.push({ label: 'Portfólio', path: '/portfolio' })
    trail.push(page)
    graph.push({ '@type': 'BreadcrumbList', itemListElement: trail.map(({ label, path }, index) => ({
      '@type': 'ListItem', position: index + 1, name: label, item: site + path,
    })) })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function NavigationSeo({ content }: { content: PublicContent }) {
  const { pathname, search } = useLocation()
  const page = pageFor(content, new URL(pathname + search, site))
  return <Seo page={page} content={content} index={import.meta.env.PROD && window.location.origin === site} />
}

export function Seo({ page, content, index }: { page?: Page; content: PublicContent; index: boolean }) {
  if (!page) return <><title>Página não encontrada | JDF</title><meta name="robots" content="noindex, nofollow" /></>
  const canonical = site + page.path
  const description = page.description.replace(/\s+/g, ' ').trim()
  const summary = description.length > 160 ? description.slice(0, 157).trimEnd() + '…' : description
  const alt = brand + ' · ' + area
  return <>
    <title>{page.title}</title>
    <meta name="description" content={summary} />
    <meta name="robots" content={index && page.indexable ? 'index, follow' : 'noindex, follow'} />
    <link rel="canonical" href={canonical} />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="pt_BR" />
    <meta property="og:site_name" content={brand} />
    <meta property="og:title" content={page.title} />
    <meta property="og:description" content={summary} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content={image} />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content={alt} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={page.title} />
    <meta name="twitter:description" content={summary} />
    <meta name="twitter:image" content={image} />
    <meta name="twitter:image:alt" content={alt} />
    {page.indexable && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(structuredData(page, content)) }} />}
  </>
}
