import type { Timestamp } from 'firebase/firestore'
import type { BannerAlignment, BannerBackground, BannerDocument, PublicImage } from '@/types/firebase'
import { safeHttps } from '@/modules/company-settings/settings-links'

export type Banner = BannerDocument & { id: string }
export type PublicBanner = Omit<Banner, 'createdAt' | 'updatedAt' | 'startsAt' | 'endsAt'> & {
  createdAt: Timestamp | number
  startsAt?: Timestamp | number
  endsAt?: Timestamp | number
}

export function millis(value: Timestamp | number) {
  return typeof value === 'number' ? value : value.toMillis()
}

export type BannerFields = {
  title: string
  subtitle: string
  destination: string
  buttonLabel: string
  image: PublicImage | null
  alignment: BannerAlignment
  overlay: number
  background: BannerBackground
  startsAt: string
  endsAt: string
}
export type BannerContent = Pick<BannerFields, 'title' | 'subtitle' | 'destination' | 'buttonLabel' | 'image' | 'alignment' | 'overlay' | 'background'>
export type BannerTextField = 'title' | 'subtitle' | 'buttonLabel'
export type BannerState = 'published' | 'scheduled' | 'expired' | 'draft' | 'archived'
export const defaultButtonLabel = 'Saiba mais'
export const defaultOverlay = 75
export const bannerLimits = { title: 120, subtitle: 500, buttonLabel: 40, destination: 2048 }
export const bannerBackgrounds = [
  { value: 'classic', label: 'Azul clássico' },
  { value: 'institutional', label: 'Institucional' },
  { value: 'promotion', label: 'Laranja' },
  { value: 'services', label: 'Azul profundo' },
  { value: 'products', label: 'Azul com amarelo' },
] as const satisfies readonly { value: BannerBackground; label: string }[]

const internalDestination = /^(?:\/|\/(?:sobre|contato|portfolio|servicos|produtos|orcamento)|\/(?:servicos|produtos|categorias)\/[a-z0-9]+(?:-[a-z0-9]+)*)(?:[?#][^\s\\]*)?$/
const externalDestination = /^https:\/\/(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z\d](?:[a-z\d-]*[a-z\d])?(?::\d{1,5})?(?:[/?#][^\s\\]*)?$/i

export function safeBannerDestination(value: string | undefined) {
  if (!value || value.length > bannerLimits.destination || /[\p{Cc}\s\\]/u.test(value)) return
  if (internalDestination.test(value)) return value
  if (value.startsWith('https://') && externalDestination.test(value)) return safeHttps(value)
}

const localTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const displayTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
})

function localDateTime(date: Date) {
  return localTime.format(date).replace(' ', 'T')
}

export function bannerDateInput(value?: Timestamp) {
  return value ? localDateTime(value.toDate()) : ''
}

// Encontra o instante correspondente ao horário civil de São Paulo, inclusive em fusos distintos.
export function parseBannerDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const wallTime = Date.parse(value + 'Z')
  if (!Number.isFinite(wallTime)) return null
  const guess = new Date(wallTime)
  const offset = Date.parse(localDateTime(guess) + 'Z') - wallTime
  if (!Number.isFinite(offset)) return null
  const date = new Date(wallTime - offset)
  return localDateTime(date) === value ? date : null
}

export function formatBannerDate(value: Timestamp) {
  return displayTime.format(value.toDate())
}

export function bannerContent(banner?: Partial<PublicBanner>): BannerContent {
  return {
    title: banner?.title ?? '', subtitle: banner?.subtitle ?? '', image: banner?.image ?? null,
    destination: banner?.destination ?? '', buttonLabel: banner?.buttonLabel ?? defaultButtonLabel,
    alignment: banner?.alignment ?? 'left', overlay: banner?.overlay ?? defaultOverlay,
    background: banner?.background ?? 'classic',
  }
}

export const institutionalBanner = bannerContent({
  title: 'Materiais e serviços elétricos',
  subtitle: 'Conheça a JDF e encontre o que precisa para seu próximo projeto.',
  destination: '/sobre', buttonLabel: 'Conheça a JDF', background: 'institutional', overlay: 65,
})

export function bannerFields(banner?: Banner): BannerFields {
  return { ...bannerContent(banner), startsAt: bannerDateInput(banner?.startsAt), endsAt: bannerDateInput(banner?.endsAt) }
}

export function bannerState(banner: PublicBanner, now: number): BannerState {
  if (banner.status === 'ARCHIVED') return 'archived'
  if (banner.status !== 'PUBLISHED' || !banner.active) return 'draft'
  if (banner.endsAt && millis(banner.endsAt) <= now) return 'expired'
  if (banner.startsAt && millis(banner.startsAt) > now) return 'scheduled'
  return 'published'
}

export function sortBanners<T extends PublicBanner>(banners: T[]) {
  return [...banners].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)
    || millis(a.createdAt) - millis(b.createdAt) || a.id.localeCompare(b.id))
}

export function visibleBanners(banners: PublicBanner[], now: number) {
  return sortBanners(banners.filter((banner) => bannerState(banner, now) === 'published'))
}

export type BannerErrors = Partial<Record<keyof BannerFields, string>>

export function validateBanner(fields: BannerFields): BannerErrors {
  const errors: BannerErrors = {}
  if (!fields.title.trim()) errors.title = 'Informe o título do banner.'
  for (const key of Object.keys(bannerLimits) as (keyof typeof bannerLimits)[]) {
    if (fields[key].trim().length > bannerLimits[key]) errors[key] = 'Use até ' + bannerLimits[key] + ' caracteres.'
  }
  if (fields.destination.trim() && !safeBannerDestination(fields.destination.trim())) {
    errors.destination = 'Informe uma rota pública da JDF ou uma URL HTTPS válida.'
  }
  if (fields.destination.trim() && !fields.buttonLabel.trim()) errors.buttonLabel = 'Informe o texto do botão.'
  if (!['left', 'center', 'right'].includes(fields.alignment)) errors.alignment = 'Escolha a posição do conteúdo.'
  if (!bannerBackgrounds.some(({ value }) => value === fields.background)) errors.background = 'Escolha um fundo válido.'
  if (!Number.isInteger(fields.overlay) || fields.overlay < 0 || fields.overlay > 100) errors.overlay = 'Escolha um valor entre 0 e 100.'
  if (fields.startsAt || fields.endsAt) {
    const start = parseBannerDate(fields.startsAt)
    const end = parseBannerDate(fields.endsAt)
    if (!start) errors.startsAt = 'Informe uma data e hora de início válidas.'
    if (!end) errors.endsAt = 'Informe uma data e hora de término válidas.'
    else if (start && end <= start) errors.endsAt = 'O término deve ser posterior ao início.'
  }
  return errors
}
