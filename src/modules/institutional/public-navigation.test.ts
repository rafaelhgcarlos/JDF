import { expect, it } from 'vitest'
import { publicContact, publicNavigation, publicQuoteSubject } from './public-navigation'

it('deriva os links da mesma configuração que controla as seções públicas', () => {
  const paths = publicNavigation({ kind: 'ready', settings: { catalogEnabled: true, sections: { services: false, portfolio: true, contact: false } } }).map(({ path }) => path)
  expect(paths).toEqual(['/', '/produtos', '/portfolio', '/sobre'])
  expect(publicNavigation({ kind: 'ready', settings: null }).map(({ path }) => path)).toEqual(['/', '/servicos', '/portfolio', '/sobre', '/contato'])
  for (const kind of ['loading', 'error'] as const) {
    expect(publicNavigation({ kind }).map(({ path }) => path)).toEqual(['/', '/sobre'])
  }
})

it('oferece orçamento editável apenas com WhatsApp válido e seção de contato ativa', () => {
  const settings = { catalogEnabled: false, phone: '(11) 3456-7890', whatsapp: '(11) 91234-5678',
    socialLinks: { instagram: 'https://example.test/jdf', facebook: 'javascript:alert(1)' }, mapUrl: 'http://example.test/mapa',
    address: 'Rua: Rua fictícia\nNúmero: 10', hours: 'Segunda-feira: 08:00 às 18:00' }
  const contact = publicContact({ kind: 'ready', settings })
  expect(contact.phone?.href).toBe('tel:+551134567890')
  expect(new URL(contact.whatsapp!.href).pathname).toBe('/5511912345678')
  expect(new URL(contact.whatsapp!.href).searchParams.get('text')).toMatch(/orçamento/)
  expect(contact.address).toBe('Rua fictícia, 10')
  expect(contact.instagram).toBe(settings.socialLinks.instagram)
  expect(contact.facebook).toBeUndefined()
  expect(contact.mapHref).toBeUndefined()
  expect(publicContact({ kind: 'ready', settings: { ...settings, whatsapp: '123' } }).whatsapp).toBeUndefined()
  expect(publicContact({ kind: 'ready', settings: { ...settings, sections: { contact: false } } })).toEqual({})
})

it('usa apenas páginas e referências disponíveis para contextualizar os orçamentos', () => {
  const origin = 'https://example.test'
  const links = publicNavigation({ kind: 'ready', settings: { catalogEnabled: true } })
  const entry = { label: 'Iluminação', slug: 'iluminacao', href: '/categorias/iluminacao' }
  expect(publicQuoteSubject('/produtos', origin, links, null)).toEqual({ kind: 'product', url: origin + '/produtos' })
  expect(publicQuoteSubject(entry.href, origin, links, entry)).toEqual({ kind: 'category', name: entry.label, url: origin + entry.href })
  expect(publicQuoteSubject('/portfolio', origin, links, entry)).toEqual({ kind: 'portfolio', url: origin + '/portfolio' })
  expect(publicQuoteSubject('/servicos/inexistente', origin, links, entry)).toEqual({ kind: 'general' })
  expect(publicQuoteSubject('/produtos', origin, links.filter(({ id }) => id !== 'products'), null)).toEqual({ kind: 'general' })
})
