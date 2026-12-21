import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PortfolioMobileEditor } from './PortfolioMobileEditor'
import { PortfolioProperties } from './PortfolioProperties'
import { portfolioFields } from './portfolio-model'

const image = { id: 'ficticia', url: 'https://example.test/foto.webp', alt: 'Foto fictícia', width: 800, height: 600 }

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('permite continuar sem fotografias e oferece as ações de rascunho e publicação somente na segunda etapa', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }))
  const props = {
    fields: portfolioFields(), status: 'DRAFT' as const, layoutPicker: <p>Formato</p>, photoStage: <p>Área de envio</p>,
    properties: <p>Campos da publicação</p>, unusedPhotos: false, disabled: false, dirty: false, saving: null, failure: '',
    onBack: vi.fn(), onContinue: vi.fn(), onEditPhotos: vi.fn(), onDraft: vi.fn(), onPublish: vi.fn(),
  }
  const view = render(<PortfolioMobileEditor {...props} step={1} />)
  expect(screen.getByRole('heading', { name: 'Fotografias' })).toBe(document.activeElement)
  expect(screen.getByText('Área de envio')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Publicar' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  expect(props.onContinue).toHaveBeenCalledOnce()
  view.rerender(<PortfolioMobileEditor {...props} step={2} />)
  expect(screen.getByRole('heading', { name: 'Publicação' })).toBe(document.activeElement)
  expect(screen.queryByText('Área de envio')).toBeNull()
  expect(screen.getByText('Campos da publicação')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
  fireEvent.click(screen.getByRole('button', { name: 'Publicar' }))
  fireEvent.click(screen.getByRole('button', { name: 'Editar fotografias' }))
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para fotografias' }))
  expect(props.onDraft).toHaveBeenCalledOnce()
  expect(props.onPublish).toHaveBeenCalledOnce()
  expect(props.onEditPhotos).toHaveBeenCalledOnce()
  expect(props.onBack).toHaveBeenCalledOnce()
})

it('apresenta detalhes, consentimento e textos da fotografia selecionada juntos na publicação mobile', () => {
  const fields = { ...portfolioFields(), layout: 'comparison' as const, title: 'Revisão elétrica', beforeImage: image, afterImage: image, beforeCaption: 'Original', afterCaption: 'Resultado' }
  const onChange = vi.fn()
  const onAltChange = vi.fn()
  const onSelectSlot = vi.fn()
  const props = { fields, errors: {}, services: [], onRetryServices: vi.fn(), onChange, onAltChange,
    tab: 'details' as const, onTabChange: vi.fn(), onSelectSlot, disabled: false, mobile: true }
  const view = render(<PortfolioProperties {...props} selectedSlot="beforeImage" />)
  expect(screen.getByLabelText('Título do trabalho')).toBeTruthy()
  expect(screen.getByLabelText('Serviço relacionado')).toBeTruthy()
  expect(screen.getByLabelText('Descrição')).toBeTruthy()
  expect(screen.getByLabelText('Legenda').getAttribute('id')).toBe('portfolio-beforeCaption')
  fireEvent.click(screen.getByRole('button', { name: 'Depois' }))
  expect(onSelectSlot).toHaveBeenCalledWith('afterImage')
  view.rerender(<PortfolioProperties {...props} selectedSlot="afterImage" />)
  fireEvent.change(screen.getByLabelText('Legenda'), { target: { value: 'Legenda revisada' } })
  expect(onChange).toHaveBeenCalledWith('afterCaption', 'Legenda revisada')
  fireEvent.change(screen.getByLabelText('Texto alternativo'), { target: { value: 'Descrição acessível' } })
  expect(onAltChange).toHaveBeenCalledWith('afterImage', 'Descrição acessível')
  fireEvent.click(screen.getByRole('checkbox', { name: /Tenho autorização/ }))
  expect(onChange).toHaveBeenCalledWith('authorized', true)
})
