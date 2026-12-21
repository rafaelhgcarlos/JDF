import type { Timestamp } from 'firebase/firestore'

export const CONTENT_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const

export type ContentStatus = typeof CONTENT_STATUS[keyof typeof CONTENT_STATUS]

export type FirestoreTimestamps = {
  createdAt: Timestamp | null
  updatedAt: Timestamp | null
}

type PersistedTimestamps = {
  readonly createdAt: Timestamp
  updatedAt: Timestamp
}

export type AdminDocument = PersistedTimestamps & { role: 'ADMIN'; active: boolean }

export type PublicImage = {
  url: string
  id: string
  width: number
  height: number
  alt: string
}

export type PublicSettingsDocument = PersistedTimestamps & {
  catalogEnabled: boolean
  name?: string
  description?: string
  phone?: string
  whatsapp?: string
  address?: string
  hours?: string
  mapUrl?: string
  logo?: PublicImage
  socialLinks?: Partial<Record<'instagram' | 'facebook', string>>
  sections?: Partial<Record<'banners' | 'services' | 'portfolio' | 'testimonials' | 'contact', boolean>>
}

export type ContentDocument = PersistedTimestamps & { status: ContentStatus; active: boolean }
type NamedContent = ContentDocument & { name: string; slug: string }

export type ProductDocument = NamedContent & {
  reference?: string
  categoryId?: string
  brandId?: string
  description?: string
  specifications?: string
  unit?: string
  images?: PublicImage[]
  priceCents?: number
  available?: boolean
  featured?: boolean
}

export type ClassificationDocument = NamedContent & { image?: PublicImage; order?: number }

export type ServiceDocument = NamedContent & {
  summary?: string
  description?: string
  images?: PublicImage[]
  featured?: boolean
}

export type PortfolioDocument = ContentDocument & {
  title: string
  authorized: boolean
  layout?: 'single' | 'comparison'
  serviceId?: string
  description?: string
  image?: PublicImage
  imageCaption?: string
  beforeImage?: PublicImage
  beforeCaption?: string
  afterImage?: PublicImage
  afterCaption?: string
}

type PublicationInterval = { startsAt: Timestamp; endsAt: Timestamp }

export type BannerAlignment = 'left' | 'center' | 'right'
export type BannerBackground = 'classic' | 'institutional' | 'promotion' | 'services' | 'products'

export type BannerDocument = ContentDocument & {
  title: string
  subtitle?: string
  image?: PublicImage
  order?: number
  destination?: string
  buttonLabel?: string
  alignment?: BannerAlignment
  overlay?: number
  background?: BannerBackground
} & (PublicationInterval | { startsAt?: never; endsAt?: never })

export type PromotionDocument = ContentDocument & PublicationInterval & { productId: string; priceCents: number }

export type TestimonialDocument = ContentDocument & { displayName: string; text: string; authorized: boolean }
