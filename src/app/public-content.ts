import { createContext, useContext } from 'react'
import type { SettingsValues } from '@/modules/company-settings/settings-model'
import type { InstitutionalContent } from '@/modules/institutional/institutional-model'
import type { MenuEntry } from '@/modules/institutional/public-navigation'
import type { PublicService } from '@/modules/services/public-service-model'
import type { PublicPortfolioWork } from '@/modules/portfolio/public-portfolio-store'
import type { PublicBanner } from '@/modules/banners/banner-model'

export type PublicContent = {
  settings: SettingsValues | null
  services: PublicService[]
  products: MenuEntry[]
  institutional?: InstitutionalContent
  banners?: PublicBanner[]
  portfolio?: { entries: PublicPortfolioWork[]; hasMore: boolean; cursor?: { createdAt: number; id: string } }
  work?: PublicPortfolioWork | null
}

export const InitialContent = createContext<PublicContent | undefined>(undefined)
export function useInitialContent() {
  return useContext(InitialContent)
}

export const site = 'https://jdfmateriais.com.br'
export const browserOrigin = typeof window === 'undefined' ? site : window.location.origin
