import type { ComponentType } from 'react'
import { matchPath } from 'react-router'
import { BriefcaseBusiness, House, LayoutList, Megaphone, Package, Settings, Tags, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AdminHomePage } from './AdminHomePage'

type AdminModule = {
  segment: string
  label: string
  icon: LucideIcon
  primary?: boolean
  page?: ComponentType
}

const modules: readonly AdminModule[] = [
  { segment: '', label: 'Início', icon: House, primary: true, page: AdminHomePage },
  { segment: 'servicos', label: 'Serviços', icon: Wrench, primary: true },
  { segment: 'produtos', label: 'Produtos', icon: Package, primary: true },
  { segment: 'categorias', label: 'Categorias', icon: LayoutList },
  { segment: 'portfolio', label: 'Portfólio', icon: BriefcaseBusiness, primary: true },
  { segment: 'banners', label: 'Banners', icon: Megaphone },
  { segment: 'promocoes', label: 'Promoções', icon: Tags },
  { segment: 'configuracoes', label: 'Configurações', icon: Settings },
]

export const availableAdminModules = modules
  .filter((entry): entry is AdminModule & { page: ComponentType } => Boolean(entry.page))
  .map((entry) => ({ ...entry, href: entry.segment ? '/admin/' + entry.segment : '/admin' }))

export type AvailableAdminModule = typeof availableAdminModules[number]

export function findAdminModule(pathname: string) {
  return availableAdminModules.find(({ href, segment }) => matchPath(segment ? href + '/*' : href, pathname))
}

export function adminDestination(value: unknown) {
  if (typeof value !== 'string' || !/^\/admin(?:\/|[?#]|$)/.test(value) || /[\s\\]/.test(value)) return '/admin'
  const path = value.split(/[?#]/, 1)[0] ?? ''
  return findAdminModule(path) ? value : '/admin'
}
