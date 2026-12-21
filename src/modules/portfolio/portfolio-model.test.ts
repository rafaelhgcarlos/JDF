import { Timestamp } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { portfolioFields, portfolioPhotos, portfolioStatus, replacePortfolioPhoto, validatePortfolio } from './portfolio-model'
import type { PortfolioWork } from './portfolio-model'

const image = { url: 'https://example.test/foto.webp', id: 'foto', width: 800, height: 600, alt: 'Foto do trabalho fictício' }
const timestamp = Timestamp.fromMillis(0)

it('permite rascunho incompleto e exige serviço, foto acessível e autorização na publicação', () => {
  const fields = { ...portfolioFields(), title: 'Trabalho fictício' }
  expect(validatePortfolio(fields, 'DRAFT')).toEqual({})
  expect(validatePortfolio(fields, 'PUBLISHED')).toMatchObject({ serviceId: expect.any(String), image: expect.any(String), authorized: expect.any(String) })
  expect(validatePortfolio({ ...fields, serviceId: 'servico', authorized: true, image: { ...image, alt: ' ' } }, 'PUBLISHED').image).toBeTruthy()
  expect(validatePortfolio({ ...fields, serviceId: 'servico', authorized: true, image }, 'PUBLISHED')).toEqual({})
})

it('requer o par completo e mantém apenas as fotos selecionadas para apresentação', () => {
  const fields = { ...portfolioFields(), layout: 'comparison' as const, title: 'Comparação fictícia', serviceId: 'servico',
    authorized: true, image, beforeImage: image, beforeCaption: 'Antes da intervenção' }
  expect(validatePortfolio(fields, 'PUBLISHED').afterImage).toBeTruthy()
  const completed = { ...fields, afterImage: { ...image, id: 'depois' }, afterCaption: 'Depois da intervenção' }
  expect(validatePortfolio(completed, 'PUBLISHED')).toEqual({})
  expect(portfolioPhotos(completed).map(({ slot, caption }) => [slot, caption])).toEqual([
    ['beforeImage', 'Antes da intervenção'], ['afterImage', 'Depois da intervenção'],
  ])
  const changed = replacePortfolioPhoto(completed, 'beforeImage', { ...image, id: 'nova' })
  expect(changed.authorized).toBe(false)
  expect(changed.afterImage).toEqual(completed.afterImage)
  expect(completed.authorized).toBe(true)
})

it('interpreta formatos legados e distingue publicações ocultas por autorização revogada', () => {
  const legacy: PortfolioWork = { id: 'ficticio', title: 'Legado', status: 'PUBLISHED', active: true,
    authorized: false, createdAt: timestamp, updatedAt: timestamp, beforeImage: image, afterImage: image }
  expect(portfolioFields(legacy).layout).toBe('comparison')
  expect(portfolioStatus(legacy)).toBe('HIDDEN')
  expect(portfolioFields({ ...legacy, beforeImage: undefined, afterImage: undefined, image }).layout).toBe('single')
})
