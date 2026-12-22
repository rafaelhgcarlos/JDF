import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { PublicServiceDescription } from './PublicServiceDescription'
import { PublicServicePhoto, servicePhotoSources } from './PublicServicePhoto'

afterEach(cleanup)

it('renderiza a formatação do editor como conteúdo semântico e ignora HTML e recursos externos', () => {
  const { container } = render(<PublicServiceDescription value={'## Etapas\n\n**Segurança** e *conforto*.\nLinha seguinte\n\n1. Avaliar\n2. Orientar\n\n[Link](https://example.test)\n\n![Imagem](https://example.test/foto.png)\n\n<script>alert(1)</script>'} />)
  expect(screen.getByRole('heading', { name: 'Etapas', level: 3 })).toBeTruthy()
  expect(screen.getByText('Segurança', { selector: 'strong' })).toBeTruthy()
  expect(screen.getByText('conforto', { selector: 'em' })).toBeTruthy()
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(container.querySelector('br')).toBeTruthy()
  expect(container.querySelector('script, img, a, [contenteditable], [role="textbox"]')).toBeNull()
})

it('usa variantes proporcionais do ImageKit e tenta a imagem original antes do estado de erro', () => {
  const image = { id: 'fixture', url: 'https://ik.imagekit.io/demo/foto.webp', width: 800, height: 600, alt: 'Foto fictícia' }
  const sources = servicePhotoSources(image)!
  expect(sources).toContain('tr=w-480 480w')
  expect(sources).toContain(image.url + ' 800w')
  expect(sources).not.toContain('1200w')
  expect(servicePhotoSources({ ...image, url: image.url + '?ik-s=assinatura' })).toBeUndefined()
  expect(servicePhotoSources({ ...image, url: 'https://example.test/foto.webp' })).toBeUndefined()
  render(<PublicServicePhoto image={image} alt={image.alt} sizes="400px" />)
  const photo = screen.getByRole('img', { name: image.alt })
  expect(photo.getAttribute('srcset')).toBe(sources)
  fireEvent.error(photo)
  expect(photo.getAttribute('srcset')).toBeNull()
  fireEvent.error(photo)
  expect(screen.getByText('Fotografia indisponível')).toBeTruthy()
})
