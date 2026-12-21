import { cleanup, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PortfolioPhotoStage } from './PortfolioPhotoStage'
import { portfolioFields } from './portfolio-model'

const photo = { url: 'https://example.test/foto.webp', id: 'foto', width: 800, height: 600, alt: 'Foto fictícia' }
const file = new File(['fotografia'], 'foto.png', { type: 'image/png' })

function actions() {
  return { onOpen: vi.fn(), onCrop: vi.fn(), onZoom: vi.fn(), onRemove: vi.fn(), onCaptions: vi.fn() }
}

afterEach(cleanup)

it('seleciona arquivos diretamente na prévia vazia e mantém o destino de cada foto', () => {
  const handlers = actions()
  const view = render(<PortfolioPhotoStage fields={portfolioFields()} errors={{}} disabled={false} {...handlers} />)
  fireEvent.change(screen.getByLabelText('Galeria: Foto do trabalho'), { target: { files: [file] } })
  expect(handlers.onOpen).toHaveBeenCalledWith('image', screen.getByRole('button', { name: 'Selecionar fotos: Foto do trabalho' }), file)
  view.rerender(<PortfolioPhotoStage fields={{ ...portfolioFields(), layout: 'comparison' }} errors={{}} disabled={false} {...handlers} />)
  fireEvent.change(screen.getByLabelText('Câmera: Depois'), { target: { files: [file] } })
  expect(handlers.onOpen).toHaveBeenLastCalledWith('afterImage', expect.any(HTMLElement), file)
})

it('mantém o comparador interativo e direciona um arquivo arrastado ao lado correspondente', async () => {
  const handlers = actions()
  render(<PortfolioPhotoStage fields={{ ...portfolioFields(), layout: 'comparison', beforeImage: photo, afterImage: photo }} errors={{}} disabled={false} {...handlers} />)
  const stage = screen.getByRole('group', { name: 'Prévia interativa das fotografias' })
  vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 300))
  expect(screen.getByRole('slider', { name: 'Comparar antes e depois' })).toBeTruthy()
  const event = createEvent.drop(stage, { dataTransfer: { files: [file], types: ['Files'], items: [{ kind: 'file', type: file.type, getAsFile: () => file }] } })
  Object.defineProperty(event, 'clientX', { value: 300 })
  fireEvent(stage, event)
  await waitFor(() => expect(handlers.onOpen).toHaveBeenCalledWith('afterImage', screen.getByRole('button', { name: 'Ações da foto: Depois' }), file))
})

it('identifica as ações de galeria e câmera de cada fotografia na etapa mobile', () => {
  const handlers = actions()
  const view = render(<PortfolioPhotoStage fields={{ ...portfolioFields(), layout: 'comparison' }} errors={{}} disabled={false} mobile {...handlers} />)
  expect(screen.getByRole('button', { name: 'Galeria: Antes' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Galeria: Depois' })).toBeTruthy()
  const camera = view.container.querySelector('input[capture][aria-label="Câmera: Depois"]')!
  fireEvent.change(camera, { target: { files: [file] } })
  expect(handlers.onOpen).toHaveBeenCalledWith('afterImage', screen.getByRole('button', { name: 'Câmera: Depois' }), file)
})

it('expõe as ações da imagem preenchida e informa arquivos inválidos sem alterar a foto', async () => {
  const handlers = actions()
  const view = render(<PortfolioPhotoStage fields={{ ...portfolioFields(), image: photo }} errors={{}} disabled={false} {...handlers} />)
  fireEvent.click(screen.getByRole('button', { name: 'Recortar foto' }))
  expect(handlers.onCrop).toHaveBeenCalledWith('image', expect.any(HTMLElement))
  fireEvent.click(screen.getByRole('button', { name: 'Ampliar foto' }))
  expect(handlers.onZoom).toHaveBeenCalledWith('image', expect.any(HTMLElement))
  fireEvent.click(screen.getByRole('button', { name: 'Remover foto' }))
  expect(handlers.onRemove).toHaveBeenCalledWith('image', expect.any(HTMLElement))
  view.rerender(<PortfolioPhotoStage fields={portfolioFields()} errors={{}} disabled={false} {...handlers} />)
  fireEvent.change(screen.getByLabelText('Galeria: Foto do trabalho'), { target: { files: [new File(['texto'], 'texto.txt', { type: 'text/plain' })] } })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(handlers.onOpen).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Galeria: Foto do trabalho'), { target: { files: [file] } })
  expect(screen.queryByRole('alert')).toBeNull()
  expect(handlers.onOpen).toHaveBeenCalledWith('image', expect.any(HTMLElement), file)
})
