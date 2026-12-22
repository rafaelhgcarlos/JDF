import { contactDigits, displayAddress, parseLabeledAddress, safeHttps } from '@/modules/company-settings/settings-links'
import type { SettingsValues } from '@/modules/company-settings/settings-model'
import { whatsappQuote } from '@/modules/whatsapp/whatsapp'
import type { QuoteSubject, WhatsAppQuote } from '@/modules/whatsapp/whatsapp'
import type { PublicServicesState } from '@/modules/services/public-service-model'

export const publicRoutes = [
  { id: 'home', path: '/', label: 'Início', title: 'Início' },
  { id: 'products', path: '/produtos', label: 'Produtos', title: 'Produtos' },
  { id: 'services', path: '/servicos', label: 'Serviços', title: 'Serviços' },
  { id: 'portfolio', path: '/portfolio', label: 'Portfólio', title: 'Portfólio' },
  { id: 'about', path: '/sobre', label: 'Sobre a JDF', title: 'Sobre a JDF' },
  { id: 'contact', path: '/contato', label: 'Contato', title: 'Contato' },
] as const

export type PublicRoute = typeof publicRoutes[number]
export type PublicSettingsState = { kind: 'loading' | 'error' } | { kind: 'ready'; settings: SettingsValues | null }
export type MenuKind = 'products' | 'services'
export type MenuEntry = { label: string; slug: string; href: string }
export type MenuState = { kind: 'idle' | 'loading' | 'error' } | { kind: 'ready'; entries: MenuEntry[] }
export type PublicMenus = Record<MenuKind, MenuState>

export function emptyPublicMenus(): PublicMenus {
  return { products: { kind: 'idle' }, services: { kind: 'idle' } }
}

export function menuKind(route: PublicRoute): MenuKind | undefined {
  return route.id === 'products' || route.id === 'services' ? route.id : undefined
}

export function publicRouteActive(route: PublicRoute, pathname: string) {
  return pathname === route.path || (route.id !== 'home' && pathname.startsWith(route.path + '/'))
    || (route.id === 'products' && pathname.startsWith('/categorias/'))
}

export function menuEntry(kind: MenuKind, name: unknown, slug: unknown): MenuEntry | null {
  if (typeof name !== 'string' || !name.trim() || typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null
  return { label: name.trim(), slug, href: (kind === 'products' ? '/categorias/' : '/servicos/') + slug }
}

export function publicNavigation(state: PublicSettingsState): PublicRoute[] {
  return publicRoutes.filter(({ id }) => {
    if (id === 'home' || id === 'about') return true
    if (state.kind !== 'ready') return false
    if (id === 'products') return state.settings?.catalogEnabled === true
    return state.settings?.sections?.[id] !== false
  })
}

type ContactLink = { label: string; href: string }

export type PublicContact = {
  phone?: ContactLink
  whatsapp?: ContactLink & WhatsAppQuote
  address?: string
  location?: string
  hours?: string
  mapHref?: string
  instagram?: string
  facebook?: string
}

export function publicQuoteSubject(pathname: string, origin: string, links: PublicRoute[], entry: MenuEntry | null): QuoteSubject {
  pathname = pathname.replace(/\/+$/, '') || '/'
  const route = links.find((item) => publicRouteActive(item, pathname))
  if (!route) return { kind: 'general' }
  const kind = route.id === 'products' ? 'product' : route.id === 'services' ? 'service' : route.id === 'portfolio' ? 'portfolio' : undefined
  if (!kind) return { kind: 'general' }
  if (pathname === route.path) return { kind, url: origin + route.path }
  return entry?.href === pathname ? { kind: route.id === 'products' ? 'category' : kind, name: entry.label, url: origin + entry.href }
    : { kind: 'general' }
}

export function publicContact(state: PublicSettingsState, subject?: QuoteSubject): PublicContact {
  if (state.kind !== 'ready' || !state.settings || state.settings.sections?.contact === false) return {}
  const settings = state.settings
  const telephone = contactDigits(settings.phone)
  const whatsapp = whatsappQuote(settings.whatsapp, subject)
  const address = settings.address?.trim()
  const parts = address ? parseLabeledAddress(address) : null
  const location = parts && (parts.city || parts.state) ? [parts.city, parts.state].filter(Boolean).join(' - ') : address && displayAddress(address).split('\n')[0]
  return {
    phone: telephone && settings.phone ? { label: settings.phone.trim(), href: 'tel:+' + telephone } : undefined,
    whatsapp: whatsapp && settings.whatsapp ? { label: settings.whatsapp.trim(), ...whatsapp } : undefined,
    address: address ? displayAddress(address) : undefined,
    location: location || undefined,
    hours: settings.hours?.trim() || undefined,
    mapHref: safeHttps(settings.mapUrl),
    instagram: safeHttps(settings.socialLinks?.instagram),
    facebook: safeHttps(settings.socialLinks?.facebook),
  }
}

export type PublicLayoutContext = {
  state: PublicSettingsState
  links: PublicRoute[]
  contact: PublicContact
  menus: PublicMenus
  services: PublicServicesState
  setQuoteEntry: (entry: MenuEntry | null) => void
  retry: () => void
  retryMenus: () => void
}
