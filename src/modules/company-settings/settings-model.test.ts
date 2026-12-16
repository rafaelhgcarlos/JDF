import { expect, it } from 'vitest'
import { formatContact, formToSettings, settingsSchema, settingsToForm } from './settings-model'
import { contactDigits, safeHttps } from './settings-links'

it('mantém horários antigos como texto e faz ida e volta dos horários semanais', () => {
  const legacy = 'De segunda a sexta das 08h às 18h.'
  expect(formToSettings(settingsToForm({ catalogEnabled: false, hours: legacy })).hours).toBe(legacy)
  const hours = 'Segunda-feira: 08:00 às 18:00\nDomingo: Fechado'
  const form = settingsToForm({ catalogEnabled: false, hours })
  expect(form.hoursMode).toBe('weekly')
  expect(form.week.at(-1)?.status).toBe('closed')
  expect(formToSettings(settingsSchema.parse(form)).hours).toBe(hours)
})

it('rejeita contatos inválidos, URLs malformadas e horários invertidos', () => {
  for (const link of ['http://example.com', 'https://.', 'https:///example.com', 'https://user@example.com', 'javascript:alert(1)']) {
    expect(safeHttps(link)).toBeUndefined()
  }
  const result = settingsSchema.safeParse({
    ...settingsToForm(null), phone: '11 letras', mapUrl: 'url inválida',
    week: [{ status: 'open', opens: '18:00', closes: '08:00' }, ...settingsToForm(null).week.slice(1)],
  })
  expect(result.error?.issues.map((issue) => issue.path)).toEqual([
    ['phone'], ['mapUrl'], ['week', 0, 'closes'],
  ])
  expect(formatContact('11912345678')).toBe('(11) 91234-5678')
  expect(contactDigits('+55 (11) 91234-5678')).toBe('5511912345678')
})
