import { z } from 'zod'
import { validPublicImage } from '@/shared/images/public-image'
import type { PublicImage } from '@/types/firebase'
import type { SettingsValues } from '@/modules/company-settings/settings-model'
import type { PublicService } from '@/modules/services/public-service-model'
import type { PublicPortfolioWork } from '@/modules/portfolio/public-portfolio-store'
import type { PublicContact, PublicRoute } from './public-navigation'

export const sectionIds = ['cover', 'company', 'offer', 'purpose', 'segments', 'safety', 'projects', 'partners', 'contact'] as const
export type SectionId = typeof sectionIds[number]
export const sectionLabels: Record<SectionId, string> = {
  cover: 'Abertura', company: 'Quem somos', offer: 'Materiais e serviços', purpose: 'Missão, visão e valores',
  segments: 'Segmentos e diferenciais', safety: 'Segurança e qualificações', projects: 'Projetos realizados',
  partners: 'Clientes e parceiros', contact: 'Encerramento comercial',
}

const sectionSchema = z.object({
  visible: z.boolean(), title: z.string().trim().max(120), body: z.string().trim().max(1000),
  details: z.string().trim().max(700), items: z.string().trim().max(700),
  image: z.custom<PublicImage>(validPublicImage).optional(),
}).strict()
export type InstitutionalSection = z.infer<typeof sectionSchema>
export const institutionalSchema = z.object({
  order: z.array(z.enum(sectionIds)).length(sectionIds.length).refine((order) => new Set(order).size === sectionIds.length),
  sections: z.record(z.enum(sectionIds), sectionSchema),
}).strict()
export type InstitutionalContent = z.infer<typeof institutionalSchema>

export function emptyInstitutional(): InstitutionalContent {
  const sections = Object.fromEntries(sectionIds.map((id) => [id, { visible: true, title: '', body: '', details: '', items: '' }])) as InstitutionalContent['sections']
  return { order: [...sectionIds], sections }
}

export type InstitutionalResources = {
  settings: SettingsValues | null; links: PublicRoute[]; contact: PublicContact;
  services: PublicService[]; projects: PublicPortfolioWork[]; coverImage?: PublicImage;
}

export type InstitutionalSlide = InstitutionalSection & {
  id: SectionId; heading: string; name: string; services?: PublicService[]; projects?: PublicPortfolioWork[];
  contact?: PublicContact; contactHref?: string; companyDescription?: string; reverse?: boolean;
}

export function lines(value: string) {
  return value.split('\n').map((line) => line.trim()).filter(Boolean)
}

export function institutionalSlides(content: InstitutionalContent, resources: InstitutionalResources): InstitutionalSlide[] {
  const { settings, links, contact, services, projects, coverImage } = resources
  const name = settings?.name?.trim() || 'JDF Materiais e Serviços Elétricos'
  const available = (id: PublicRoute['id']) => links.some((route) => route.id === id)
  let reversePhoto = false
  return content.order.flatMap((id) => {
    const section = content.sections[id]
    if (!section.visible || id === 'contact' && !available('contact')) return []
    const slide: InstitutionalSlide = { ...section, id, name, heading: section.title || sectionLabels[id] }
    if (id === 'cover') {
      slide.heading = section.title || 'Crescendo junto com você!'
      slide.image = section.image ?? coverImage
      return [slide]
    }
    if (id === 'company') slide.companyDescription = settings?.description?.trim()
    if (id === 'offer' && available('services')) slide.services = services.slice(0, 6)
    if (id === 'projects' && available('portfolio')) slide.projects = projects.slice(0, 3)
    if (id === 'contact' && Object.values(contact).some(Boolean)) {
      slide.contact = contact
      slide.contactHref = '/contato'
    }
    const meaningful = section.body || section.details || section.items || section.image || slide.companyDescription
      || slide.services?.length || slide.projects?.length || slide.contact
    if (section.image) { slide.reverse = reversePhoto; reversePhoto = !reversePhoto }
    return meaningful ? [slide] : []
  })
}

export type InstitutionalRecord = { content: InstitutionalContent; revision: string }

export function readPublication(documents: Record<string, unknown>[]): InstitutionalRecord | null {
  if (!documents.length) return null
  const { revision, order } = documents[0]!
  if (documents.length !== 3 || typeof revision !== 'string' || !revision ||
    documents.some((data) => data.revision !== revision || JSON.stringify(data.order) !== JSON.stringify(order))) throw new Error('Revisão institucional inválida.')
  const sections = Object.assign({}, ...documents.map((data) => data.sections)) as unknown
  return { content: institutionalSchema.parse({ order, sections }), revision }
}
