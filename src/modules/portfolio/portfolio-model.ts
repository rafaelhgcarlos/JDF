import type { ContentStatus, PortfolioDocument, PublicImage } from '@/types/firebase'

export type PortfolioWork = PortfolioDocument & { id: string }
export type PortfolioLayout = 'single' | 'comparison'
export type PortfolioSlot = 'image' | 'beforeImage' | 'afterImage'
export type PortfolioCaption = 'imageCaption' | 'beforeCaption' | 'afterCaption'
export type PortfolioFields = {
  title: string
  description: string
  serviceId: string
  layout: PortfolioLayout
  authorized: boolean
  image: PublicImage | null
  beforeImage: PublicImage | null
  afterImage: PublicImage | null
  imageCaption: string
  beforeCaption: string
  afterCaption: string
}
export type PortfolioErrors = Partial<Record<keyof PortfolioFields, string>>
export type PortfolioStatus = 'PUBLISHED' | 'DRAFT' | 'ARCHIVED' | 'HIDDEN'

export const portfolioLimits = { title: 120, description: 8000, caption: 500, alt: 300 }
export const photoSlots = {
  image: { label: 'Foto do trabalho', caption: 'imageCaption' },
  beforeImage: { label: 'Antes', caption: 'beforeCaption' },
  afterImage: { label: 'Depois', caption: 'afterCaption' },
} as const satisfies Record<PortfolioSlot, { label: string; caption: PortfolioCaption }>

export function portfolioFields(work?: PortfolioWork): PortfolioFields {
  const layout = work?.layout ?? (work?.beforeImage && work?.afterImage ? 'comparison' : work?.image ? 'single'
    : work?.beforeImage || work?.afterImage ? 'comparison' : 'single')
  return {
    layout, title: work?.title ?? '', description: work?.description ?? '', serviceId: work?.serviceId ?? '',
    authorized: work?.authorized === true, image: work?.image ?? null, beforeImage: work?.beforeImage ?? null,
    afterImage: work?.afterImage ?? null, imageCaption: work?.imageCaption ?? '',
    beforeCaption: work?.beforeCaption ?? '', afterCaption: work?.afterCaption ?? '',
  }
}

export function slotsForLayout(layout: PortfolioLayout): readonly [PortfolioSlot, ...PortfolioSlot[]] {
  return layout === 'comparison' ? ['beforeImage', 'afterImage'] : ['image']
}

export function portfolioPhotos(fields: PortfolioFields) {
  return slotsForLayout(fields.layout).flatMap((slot) => {
    const image = fields[slot]
    return image ? [{ slot, image, label: photoSlots[slot].label, caption: fields[photoSlots[slot].caption] }] : []
  })
}

export function replacePortfolioPhoto(fields: PortfolioFields, slot: PortfolioSlot, image: PortfolioFields[PortfolioSlot]) {
  return { ...fields, [slot]: image, authorized: false }
}

export function portfolioStatus(work: PortfolioDocument): PortfolioStatus {
  if (work.status === 'PUBLISHED' && (!work.active || !work.authorized)) return 'HIDDEN'
  return work.status
}

export function validatePortfolio(fields: PortfolioFields, status: ContentStatus): PortfolioErrors {
  const errors: PortfolioErrors = {}
  if (!fields.title.trim()) errors.title = 'Informe o título do trabalho.'
  else if (fields.title.trim().length > portfolioLimits.title) errors.title = 'Use até 120 caracteres.'
  if (fields.description.trim().length > portfolioLimits.description) errors.description = 'Use até 8.000 caracteres.'
  if (fields.serviceId && (fields.serviceId.length > 1500 || /\//.test(fields.serviceId) || ['.', '..'].includes(fields.serviceId))) {
    errors.serviceId = 'Selecione um serviço válido.'
  } else if (status === 'PUBLISHED' && !fields.serviceId) errors.serviceId = 'Selecione o serviço relacionado.'
  for (const slot of slotsForLayout(fields.layout)) {
    const photo = fields[slot]
    const caption = photoSlots[slot].caption
    if (fields[caption].trim().length > portfolioLimits.caption) errors[caption] = 'Use até 500 caracteres.'
    if (!photo) {
      if (status === 'PUBLISHED') errors[slot] = 'Adicione a foto ' + (slot === 'image' ? 'do trabalho.' : slot === 'beforeImage' ? 'de antes.' : 'de depois.')
    } else if (photo.alt.trim().length > portfolioLimits.alt) errors[slot] = 'Use até 300 caracteres no texto alternativo.'
    else if (status === 'PUBLISHED' && !photo.alt.trim()) errors[slot] = 'Informe o texto alternativo da fotografia.'
  }
  if (status === 'PUBLISHED' && !fields.authorized) errors.authorized = 'Confirme a autorização de uso das imagens.'
  return errors
}

export function normalizePortfolioSearch(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim()
}
