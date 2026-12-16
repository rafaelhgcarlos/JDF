import { z } from 'zod'
import type { PublicSettingsDocument } from '@/types/firebase'
import { contactDigits, safeHttps } from './settings-links'

export const days = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo']
export const publicSections = {
  banners: 'Banners', services: 'Serviços', portfolio: 'Portfólio', testimonials: 'Depoimentos', contact: 'Contato',
} as const

export function formatContact(value: string) {
  const digits = contactDigits(value.trim())
  if (!digits) return value.trim()
  if (!digits.startsWith('55')) return '+' + digits
  const local = digits.slice(2)
  const prefix = value.trim().startsWith('+') || value.replace(/\D/g, '').length > 11 ? '+55 ' : ''
  return `${prefix}(${local.slice(0, 2)}) ${local.slice(2, -4)}-${local.slice(-4)}`
}

const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const daySchema = z.object({
  status: z.enum(['unset', 'open', 'closed']),
  opens: z.string(),
  closes: z.string(),
})

const text = (limit: number) => z.string().trim().max(limit, `Use até ${limit} caracteres.`)
const link = text(2048).refine((value) => !value || Boolean(safeHttps(value)), 'Informe um link HTTPS válido.')
const phone = text(40).refine((value) => !value || Boolean(contactDigits(value)), 'Informe um número com DDD ou código do país.')

export const settingsSchema = z.object({
  name: text(120), description: text(8000), phone, whatsapp: phone,
  address: text(500), mapUrl: link,
  hoursMode: z.enum(['weekly', 'text']),
  legacyHours: text(500),
  week: z.array(daySchema).length(days.length),
  catalogEnabled: z.boolean(),
  socialLinks: z.object({ instagram: link, facebook: link }),
  sections: z.object({ banners: z.boolean(), services: z.boolean(), portfolio: z.boolean(), testimonials: z.boolean(), contact: z.boolean() }),
}).superRefine(({ hoursMode, week }, context) => {
  if (hoursMode !== 'weekly') return
  week.forEach(({ status, opens, closes }, index) => {
    if (status !== 'open') return
    if (!time.test(opens)) context.addIssue({ code: 'custom', path: ['week', index, 'opens'], message: 'Informe a hora de abertura.' })
    if (!time.test(closes)) context.addIssue({ code: 'custom', path: ['week', index, 'closes'], message: 'Informe a hora de fechamento.' })
    else if (time.test(opens) && closes <= opens) {
      context.addIssue({ code: 'custom', path: ['week', index, 'closes'], message: 'O fechamento deve ser depois da abertura.' })
    }
  })
})

export type SettingsForm = z.infer<typeof settingsSchema>
export type SettingsValues = Omit<PublicSettingsDocument, 'createdAt' | 'updatedAt' | 'logo'>

function emptyWeek(): SettingsForm['week'] {
  return days.map(() => ({ status: 'unset', opens: '', closes: '' }))
}

function parseHours(hours: string) {
  const week = emptyWeek()
  if (!hours.trim()) return week
  for (const line of hours.split('\n')) {
    const [day, value, extra] = line.split(': ')
    const entry = week[days.indexOf(day ?? '')]
    if (!entry || entry.status !== 'unset' || extra !== undefined || !value) return null
    if (value === 'Fechado') {
      entry.status = 'closed'
    } else {
      const [opens, closes, extraTime] = value.split(' às ')
      if (!opens || !closes || extraTime || !time.test(opens) || !time.test(closes) || closes <= opens) return null
      Object.assign(entry, { status: 'open', opens, closes })
    }
  }
  return week
}

export function settingsToForm(settings: SettingsValues | null): SettingsForm {
  const hours = settings?.hours ?? ''
  const parsed = parseHours(hours)
  return {
    name: settings?.name ?? '', description: settings?.description ?? '',
    phone: settings?.phone ?? '', whatsapp: settings?.whatsapp ?? '',
    address: settings?.address ?? '', mapUrl: settings?.mapUrl ?? '',
    hoursMode: parsed ? 'weekly' : 'text', legacyHours: parsed ? '' : hours, week: parsed ?? emptyWeek(),
    catalogEnabled: settings?.catalogEnabled === true,
    socialLinks: { instagram: settings?.socialLinks?.instagram ?? '', facebook: settings?.socialLinks?.facebook ?? '' },
    sections: {
      banners: settings?.sections?.banners !== false, services: settings?.sections?.services !== false,
      portfolio: settings?.sections?.portfolio !== false, testimonials: settings?.sections?.testimonials !== false,
      contact: settings?.sections?.contact !== false,
    },
  }
}

export function formToSettings({ hoursMode, legacyHours, week, ...fields }: SettingsForm): SettingsValues {
  const hours = hoursMode === 'text' ? legacyHours : week.flatMap(({ status, opens, closes }, index) => {
    if (status === 'closed') return [`${days[index]}: Fechado`]
    if (status === 'open' && time.test(opens) && time.test(closes) && closes > opens) return [`${days[index]}: ${opens} às ${closes}`]
    return []
  }).join('\n')
  return { ...fields, phone: formatContact(fields.phone), whatsapp: formatContact(fields.whatsapp), hours }
}
