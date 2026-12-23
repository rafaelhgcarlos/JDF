import { expect, it } from 'vitest'
import { emptyInstitutional, institutionalSchema, institutionalSlides } from './institutional-model'
import { publicContact, publicNavigation } from './public-navigation'

it('usa somente dados cadastrados e respeita a ordem e visibilidade da publicação', () => {
  const content = emptyInstitutional()
  const settings = { catalogEnabled: false, description: 'Descrição fictícia', sections: { contact: false, services: false, portfolio: false } }
  const state = { kind: 'ready', settings } as const
  const resources = { settings, contact: publicContact(state), links: publicNavigation(state), services: [], projects: [] }
  expect(institutionalSlides(content, resources).map(({ id }) => id)).toEqual(['cover', 'company'])
  content.sections.purpose.body = 'Missão fictícia'
  content.sections.partners.items = 'Cliente fictício'
  content.sections.partners.visible = false
  content.sections.contact.body = 'Contato fictício'
  content.order = ['purpose', ...content.order.filter((id) => id !== 'purpose')]
  expect(institutionalSlides(content, resources).map(({ id }) => id)).toEqual(['purpose', 'cover', 'company'])
  expect(institutionalSchema.safeParse({ ...content, order: Array(9).fill('cover') }).success).toBe(false)
})
