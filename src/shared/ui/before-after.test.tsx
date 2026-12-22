import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { BeforeAfter } from './before-after'

const before = { url: 'https://example.test/antes.webp', id: 'antes', width: 800, height: 600, alt: 'Antes da melhoria' }
const after = { ...before, id: 'depois', url: 'https://example.test/depois.webp', alt: 'Depois da melhoria' }

afterEach(cleanup)

it('altera a área visível e expõe o valor acessível do comparador', () => {
  const view = render(<BeforeAfter before={before} after={after} />)
  const slider = screen.getByRole('slider', { name: 'Comparar antes e depois' })
  expect(slider.getAttribute('aria-valuetext')).toBe('50% antes, 50% depois')
  fireEvent.change(slider, { target: { value: '80' } })
  expect(slider.getAttribute('aria-valuetext')).toBe('80% antes, 20% depois')
  expect(screen.getByAltText(before.alt).style.clipPath).toBe('inset(0 20% 0 0)')
  view.rerender(<BeforeAfter before={before} after={after} interactive={false} />)
  expect(screen.queryByRole('slider')).toBeNull()
  expect(screen.getByAltText(before.alt).style.clipPath).toBe('inset(0 50% 0 0)')
})

it('identifica a fotografia que falhou e permite visualizar a outra', () => {
  render(<BeforeAfter before={before} after={after} />)
  fireEvent.error(screen.getByAltText(before.alt))
  expect(screen.getByRole('status').textContent).toBe('Foto de antes indisponível')
  const slider = screen.getByRole('slider')
  fireEvent.change(slider, { target: { value: '0' } })
  expect(slider.getAttribute('aria-valuetext')).toBe('0% antes, 100% depois')
  expect(screen.getByAltText(after.alt)).toBeTruthy()
})

it('preserva a divisão durante um gesto vertical e aceita arraste horizontal por toque', () => {
  render(<BeforeAfter before={before} after={after} allowPageScroll />)
  const slider = screen.getByRole('slider')
  const stage = slider.closest('.before-after') as HTMLDivElement
  vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 200))
  const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0 }
  fireEvent.pointerDown(stage, { ...touch, clientX: 150, clientY: 100 })
  fireEvent.pointerMove(stage, { ...touch, clientX: 153, clientY: 60 })
  fireEvent.pointerCancel(stage, touch)
  expect(slider.getAttribute('aria-valuetext')).toBe('50% antes, 50% depois')

  fireEvent.pointerDown(stage, { ...touch, clientX: 150, clientY: 100 })
  fireEvent.pointerMove(stage, { ...touch, clientX: 210, clientY: 102 })
  fireEvent.pointerUp(stage, { ...touch, clientX: 240, clientY: 102 })
  expect(slider.getAttribute('aria-valuetext')).toBe('80% antes, 20% depois')
})
