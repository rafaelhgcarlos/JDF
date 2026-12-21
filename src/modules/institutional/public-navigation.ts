import { contactDigits, displayAddress, safeHttps } from '@/modules/company-settings/settings-links'
import type { SettingsValues } from '@/modules/company-settings/settings-model'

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
  whatsapp?: ContactLink
  quoteHref?: string
  address?: string
  hours?: string
  mapHref?: string
  instagram?: string
  facebook?: string
}

export function publicContact(state: PublicSettingsState): PublicContact {
  if (state.kind !== 'ready' || !state.settings || state.settings.sections?.contact === false) return {}
  const settings = state.settings
  const telephone = contactDigits(settings.phone)
  const whatsapp = contactDigits(settings.whatsapp)
  const whatsappHref = whatsapp ? 'https://wa.me/' + whatsapp : undefined
  return {
    phone: telephone && settings.phone ? { label: settings.phone.trim(), href: 'tel:+' + telephone } : undefined,
    whatsapp: whatsappHref && settings.whatsapp ? { label: settings.whatsapp.trim(), href: whatsappHref } : undefined,
    quoteHref: whatsappHref ? whatsappHref + '?text=' + encodeURIComponent('Olá, JDF! Gostaria de pedir um orçamento.') : undefined,
    address: settings.address?.trim() ? displayAddress(settings.address.trim()) : undefined,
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
  retry: () => void
}
