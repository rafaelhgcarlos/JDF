import { expect, it } from 'vitest'
import { businessHoursStatus, businessWeekday, groupBusinessHours, nextBusinessOpening, parseHours } from './business-hours'

const hours = 'Segunda-feira: 08:00 às 18:00 (intervalo de 12:00 às 13:00)\nDomingo: Fechado'

it('interpreta a jornada no fuso de São Paulo, incluindo os limites e o intervalo', () => {
  const at = (utc: string) => businessHoursStatus(hours, new Date(utc))
  expect(at('2026-12-21T11:00:00Z')).toMatchObject({ open: true, label: 'Aberto agora', schedule: '08:00–12:00 / 13:00–18:00' })
  expect(at('2026-12-21T15:00:00Z')).toMatchObject({ open: false, label: 'Em intervalo' })
  expect(at('2026-12-21T16:00:00Z')).toMatchObject({ open: true })
  expect(at('2026-12-21T21:00:00Z')).toMatchObject({ open: false, label: 'Fechado agora' })
  expect(at('2026-12-21T02:00:00Z')).toMatchObject({ open: false, label: 'Fechado hoje' })
})

it('resume dias consecutivos com o mesmo atendimento e preserva lacunas da escala', () => {
  expect(groupBusinessHours('Segunda-feira: 08:00 às 18:00\nTerça-feira: 08:00 às 18:00\nQuinta-feira: 08:00 às 18:00\nDomingo: Fechado')).toEqual([
    { label: 'Segunda a terça', schedule: '08:00–18:00' },
    { label: 'Quinta-feira', schedule: '08:00–18:00' },
    { label: 'Domingo', schedule: 'Fechado' },
  ])
  expect(groupBusinessHours('Horário comercial')).toBeNull()
})

it('omite o status quando a escala é textual, inválida ou o dia ainda não foi configurado', () => {
  expect(businessHoursStatus('Segunda a sexta, horário comercial', new Date('2026-12-21T14:00:00Z'))).toBeNull()
  expect(businessHoursStatus(hours, new Date('2026-12-22T14:00:00Z'))).toBeNull()
  expect(parseHours('Segunda-feira: 10:00 às 09:00')).toBeNull()
})

it('encontra a reabertura após intervalo, fechamento e virada da semana no fuso da loja', () => {
  const weekly = hours + '\nTerça-feira: 09:00 às 17:00\nSábado: 08:00 às 12:00'
  expect(nextBusinessOpening(weekly, new Date('2026-12-21T15:00:00Z'))).toEqual({ day: 'Hoje', time: '13:00', incomplete: false })
  expect(nextBusinessOpening(weekly, new Date('2026-12-21T21:00:00Z'))).toEqual({ day: 'Amanhã', time: '09:00', incomplete: false })
  expect(businessWeekday(new Date('2026-12-21T02:59:00Z'))).toBe(6)
  expect(nextBusinessOpening(weekly, new Date('2026-12-21T02:59:00Z'))).toEqual({ day: 'Amanhã', time: '08:00', incomplete: false })
  expect(nextBusinessOpening(weekly, new Date('2026-12-23T15:00:00Z'))).toEqual({ day: 'Sábado', time: '08:00', incomplete: true })
  expect(nextBusinessOpening('Domingo: Fechado', new Date('2026-12-20T12:00:00Z'))).toBeNull()
  expect(nextBusinessOpening('Horário comercial', new Date('2026-12-21T15:00:00Z'))).toBeNull()
})
