import { expect, it } from 'vitest'
import { contactMap } from './contact-map'

it.each([
  'https://www.openstreetmap.org/?mlat=-22.1&mlon=-43.2#map=17/-22.1/-43.2',
  'https://www.google.com/maps/search/?api=1&query=-22.1%2C-43.2',
  'https://www.google.com/maps/place/Loja/data=!3d-22.1!4d-43.2',
])('cria mapa com o pino explícito de %s e preserva o link configurado', (href) => {
  const map = contactMap(undefined, href)
  expect(map.external).toBe(href)
  const embed = new URL(map.embedHref!)
  expect(embed.origin).toBe('https://www.openstreetmap.org')
  expect(embed.searchParams.get('marker')).toBe('-22.1,-43.2')
  expect(new URL(map.routeHref!).searchParams.get('destination')).toBe('-22.1,-43.2')
})

it.each([
  'https://maps.app.goo.gl/ficticio',
  'https://www.google.com/maps/@-22.1,-43.2,16z',
  'https://www.openstreetmap.org/#map=17/-22.1/-43.2',
  'https://www.google.com/maps/search/?api=1&query=98,0',
  'https://example.test/?q=-22.1,-43.2',
])('usa somente o link externo quando o destino não tem coordenadas verificáveis: %s', (href) => {
  expect(contactMap(undefined, href)).toEqual({ external: href, routeHref: undefined, embedHref: undefined })
})

it('usa o endereço cadastrado para rotas e rejeita URLs inválidas', () => {
  const map = contactMap('Rua fictícia, 10\nCidade fictícia - SP', 'javascript:alert(1)')
  expect(map.external).toBeUndefined()
  expect(map.embedHref).toBeUndefined()
  expect(new URL(map.routeHref!).searchParams.get('destination')).toBe('Rua fictícia, 10, Cidade fictícia - SP')
  expect(contactMap('   ', 'http://example.test')).toEqual({ external: undefined, routeHref: undefined, embedHref: undefined })
})
