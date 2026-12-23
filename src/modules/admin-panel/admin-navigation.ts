import type { ComponentType } from 'react'
import { matchPath } from 'react-router'
import { BriefcaseBusiness, House, LayoutList, Megaphone, Package, Presentation, Settings, Tags, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AdminHomePage } from './AdminHomePage'
import { CompanySettingsPage } from '@/modules/company-settings/CompanySettingsPage'
import { ServicesPage } from '@/modules/services/ServicesPage'
import { BannersPage } from '@/modules/banners/BannersPage'
import { PortfolioPage } from '@/modules/portfolio/PortfolioPage'
import { InstitutionalAdminPage } from '@/modules/institutional/InstitutionalAdminPage'

type AdminModule = {
  segment: string
  label: string
  icon: LucideIcon
  primary?: boolean
  page?: ComponentType
  quickCreate?: { label: string; path?: string }
}

const modules: readonly AdminModule[] = [
  { segment: '', label: 'Início', icon: House, primary: true, page: AdminHomePage },
  { segment: 'servicos', label: 'Serviços', icon: Wrench, primary: true, page: ServicesPage, quickCreate: { label: 'Novo serviço', path: 'novo' } },
  { segment: 'produtos', label: 'Produtos', icon: Package, primary: true, quickCreate: { label: 'Novo produto' } },
  { segment: 'categorias', label: 'Categorias', icon: LayoutList },
  { segment: 'portfolio', label: 'Portfólio', icon: BriefcaseBusiness, primary: true, page: PortfolioPage, quickCreate: { label: 'Novo trabalho realizado', path: 'novo' } },
  { segment: 'banners', label: 'Banners', icon: Megaphone, page: BannersPage, quickCreate: { label: 'Novo banner', path: 'novo' } },
  { segment: 'institucional', label: 'Institucional', icon: Presentation, page: InstitutionalAdminPage },
  { segment: 'promocoes', label: 'Promoções', icon: Tags, quickCreate: { label: 'Nova promoção' } },
  { segment: 'configuracoes', label: 'Configurações', icon: Settings, page: CompanySettingsPage },
]

export const availableAdminModules = modules
  .filter((entry): entry is AdminModule & { page: ComponentType } => Boolean(entry.page))
  .map((entry) => ({ ...entry, href: entry.segment ? '/admin/' + entry.segment : '/admin' }))

export type AvailableAdminModule = typeof availableAdminModules[number]

export function adminQuickActions() {
  return availableAdminModules.flatMap(({ href, icon, quickCreate }) =>
    quickCreate?.path ? [{ href: href + '/' + quickCreate.path, label: quickCreate.label, icon }] : [],
  )
}

export function findAdminModule(pathname: string) {
  return availableAdminModules.find(({ href, segment }) => matchPath(segment ? href + '/*' : href, pathname))
}

export function adminDestination(value: unknown) {
  if (typeof value !== 'string' || !/^\/admin(?:\/|[?#]|$)/.test(value) || /[\s\\]/.test(value)) return '/admin'
  const path = value.split(/[?#]/, 1)[0] ?? ''
  return findAdminModule(path) ? value : '/admin'
}
