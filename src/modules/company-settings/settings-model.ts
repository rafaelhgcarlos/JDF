import { z } from 'zod'
import type { PublicSettingsDocument } from '@/types/firebase'
import { addressLabels, contactDigits, parseLabeledAddress, safeHttps } from './settings-links'

export const days = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo']
export const states = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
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

export function formatCep(value: string) {
  return value.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2')
}

const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const daySchema = z.object({
  status: z.enum(['unset', 'open', 'closed']),
  opens: z.string(), closes: z.string(),
  lunch: z.boolean(), lunchStart: z.string(), lunchEnd: z.string(),
})

const text = (limit: number) => z.string().trim().max(limit, `Use até ${limit} caracteres.`)
const addressPart = (limit: number) => text(limit).refine((value) => !/[\r\n]/.test(value), 'Use apenas uma linha.')
const link = text(2048).refine((value) => !value || Boolean(safeHttps(value)), 'Informe um link HTTPS válido.')
const phone = text(40).refine((value) => !value || Boolean(contactDigits(value)), 'Informe um número com DDD ou código do país.')

const addressSchema = z.object({
  cep: addressPart(9).refine((value) => !value || /^\d{5}-\d{3}$/.test(value), 'Informe os oito dígitos do CEP.'),
  street: addressPart(120), number: addressPart(20), extra: addressPart(80), neighborhood: addressPart(70),
  city: addressPart(70), state: addressPart(2).refine((value) => !value || states.includes(value), 'Selecione um estado válido.'),
})

export const settingsSchema = z.object({
  name: text(120), description: text(8000), phone, whatsapp: phone,
  addressMode: z.enum(['structured', 'text']),
  structuredAddress: z.object({ cep: z.string(), street: z.string(), number: z.string(), extra: z.string(),
    neighborhood: z.string(), city: z.string(), state: z.string() }),
  legacyAddress: text(500), mapUrl: link,
  hoursMode: z.enum(['weekly', 'text']), legacyHours: text(500), week: z.array(daySchema).length(days.length),
  catalogEnabled: z.boolean(),
  socialLinks: z.object({ instagram: link, facebook: link }),
  sections: z.object({ banners: z.boolean(), services: z.boolean(), portfolio: z.boolean(), testimonials: z.boolean(), contact: z.boolean() }),
}).superRefine(({ addressMode, structuredAddress, hoursMode, week }, context) => {
  if (addressMode === 'structured') {
    const result = addressSchema.safeParse(structuredAddress)
    if (!result.success) {
      result.error.issues.forEach(({ path, message }) => context.addIssue({ code: 'custom', path: ['structuredAddress', ...path], message }))
    }
  }
  if (hoursMode !== 'weekly') return
  week.forEach(({ status, opens, closes, lunch, lunchStart, lunchEnd }, index) => {
    if (status !== 'open') return
    const issue = (field: string, message: string) => context.addIssue({ code: 'custom', path: ['week', index, field], message })
    if (!time.test(opens)) issue('opens', 'Informe a hora de abertura.')
    if (!time.test(closes)) issue('closes', 'Informe a hora de fechamento.')
    else if (time.test(opens) && closes <= opens) issue('closes', 'O fechamento deve ser depois da abertura.')
    if (!lunch) return
    if (!time.test(lunchStart)) issue('lunchStart', 'Informe o início do intervalo.')
    else if (time.test(opens) && lunchStart <= opens) issue('lunchStart', 'O intervalo deve começar após a abertura.')
    if (!time.test(lunchEnd)) issue('lunchEnd', 'Informe o fim do intervalo.')
    else if ((time.test(lunchStart) && lunchEnd <= lunchStart) || (time.test(closes) && lunchEnd >= closes)) {
      issue('lunchEnd', 'O fim do intervalo deve ficar entre o início do intervalo e o fechamento.')
    }
  })
})

export type SettingsForm = z.infer<typeof settingsSchema>
export type SettingsValues = Omit<PublicSettingsDocument, 'createdAt' | 'updatedAt' | 'logo'>
type StructuredAddress = SettingsForm['structuredAddress']

const emptyAddress: StructuredAddress = { cep: '', street: '', number: '', extra: '', neighborhood: '', city: '', state: '' }
function parseAddress(text: string) {
  const address = parseLabeledAddress(text)
  return address && addressSchema.safeParse(address).success ? address : null
}

function parseHours(hours: string) {
  const week: SettingsForm['week'] = days.map(() => ({
    status: 'unset', opens: '', closes: '', lunch: false, lunchStart: '', lunchEnd: '',
  }))
  if (!hours.trim()) return week
  for (const line of hours.split('\n')) {
    const [day, value, extra] = line.split(': ')
    const entry = week[days.indexOf(day ?? '')]
    if (!entry || entry.status !== 'unset' || extra !== undefined || !value) return null
    if (value === 'Fechado') entry.status = 'closed'
    else {
      const match = /^(\d\d:\d\d) às (\d\d:\d\d)(?: \(intervalo de (\d\d:\d\d) às (\d\d:\d\d)\))?$/.exec(value)
      const [, opens, closes, lunchStart, lunchEnd] = match ?? []
      if (!opens || !closes || !time.test(opens) || !time.test(closes) || closes <= opens) return null
      if (lunchStart && lunchEnd && (!time.test(lunchStart) || !time.test(lunchEnd) || !(opens < lunchStart && lunchStart < lunchEnd && lunchEnd < closes))) return null
      Object.assign(entry, { status: 'open', opens, closes, lunch: Boolean(lunchStart), lunchStart: lunchStart ?? '', lunchEnd: lunchEnd ?? '' })
    }
  }
  return week
}

export function settingsToForm(settings: SettingsValues | null): SettingsForm {
  const hours = settings?.hours ?? ''
  const parsed = parseHours(hours)
  const address = settings?.address ?? ''
  const structuredAddress = parseAddress(address)
  return {
    name: settings?.name ?? '', description: settings?.description ?? '',
    phone: formatContact(settings?.phone ?? ''), whatsapp: formatContact(settings?.whatsapp ?? ''),
    addressMode: structuredAddress ? 'structured' : 'text', structuredAddress: structuredAddress ?? { ...emptyAddress },
    legacyAddress: structuredAddress ? '' : address, mapUrl: settings?.mapUrl ?? '',
    hoursMode: parsed ? 'weekly' : 'text', legacyHours: parsed ? '' : hours, week: parsed ?? parseHours('')!,
    catalogEnabled: settings?.catalogEnabled === true,
    socialLinks: { instagram: settings?.socialLinks?.instagram ?? '', facebook: settings?.socialLinks?.facebook ?? '' },
    sections: {
      banners: settings?.sections?.banners !== false, services: settings?.sections?.services !== false,
      portfolio: settings?.sections?.portfolio !== false, testimonials: settings?.sections?.testimonials !== false,
      contact: settings?.sections?.contact !== false,
    },
  }
}

export function formToSettings({
  addressMode, structuredAddress, legacyAddress, hoursMode, legacyHours, week, ...fields
}: SettingsForm): SettingsValues {
  const address = addressMode === 'text' ? legacyAddress : (Object.keys(addressLabels) as (keyof StructuredAddress)[])
    .flatMap((key) => structuredAddress[key]?.trim() ? [`${addressLabels[key]}: ${structuredAddress[key].trim()}`] : []).join('\n')
  const hours = hoursMode === 'text' ? legacyHours : week.flatMap(({ status, opens, closes, lunch, lunchStart, lunchEnd }, index) => {
    if (status === 'closed') return [`${days[index]}: Fechado`]
    if (status !== 'open' || !time.test(opens) || !time.test(closes) || closes <= opens) return []
    const interval = lunch && time.test(lunchStart) && time.test(lunchEnd) && opens < lunchStart && lunchStart < lunchEnd && lunchEnd < closes
      ? ` (intervalo de ${lunchStart} às ${lunchEnd})` : ''
    return [`${days[index]}: ${opens} às ${closes}${interval}`]
  }).join('\n')
  return { ...fields, phone: formatContact(fields.phone), whatsapp: formatContact(fields.whatsapp), address, hours }
}
