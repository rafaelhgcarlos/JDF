import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { ServiceShare } from './ServiceShare'

const url = 'https://example.test/servicos/iluminacao'
const name = 'Iluminação'
const originalShare = Object.getOwnPropertyDescriptor(navigator, 'share')
const originalCanShare = Object.getOwnPropertyDescriptor(navigator, 'canShare')

function setShare(share: Navigator['share'] | undefined, canShare?: Navigator['canShare']) {
  Object.defineProperty(navigator, 'share', { configurable: true, value: share })
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: canShare })
}

afterEach(() => {
  cleanup()
  if (originalShare) Object.defineProperty(navigator, 'share', originalShare)
  else Reflect.deleteProperty(navigator, 'share')
  if (originalCanShare) Object.defineProperty(navigator, 'canShare', originalCanShare)
  else Reflect.deleteProperty(navigator, 'canShare')
  vi.restoreAllMocks()
})

it('compartilha título e URL canônica e oferece a cópia direta como alternativa', async () => {
  const user = userEvent.setup()
  const share = vi.fn().mockResolvedValue(undefined)
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  setShare(share, () => true)
  render(<ServiceShare name={name} url={url} />)
  await user.click(screen.getByRole('button', { name: 'Compartilhar serviço' }))
  expect(share).toHaveBeenCalledWith({ title: 'Iluminação | JDF', url })
  expect(copy).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Copiar link do serviço' }))
  expect(copy).toHaveBeenCalledWith(url)
  expect(await screen.findByText('Link copiado.')).toBeTruthy()
})

it('copia o endereço quando o dispositivo não oferece compartilhamento nativo', async () => {
  const user = userEvent.setup()
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  setShare(undefined)
  render(<ServiceShare name={name} url={url} />)
  await user.click(screen.getByRole('button', { name: 'Copiar link do serviço' }))
  expect(copy).toHaveBeenCalledWith(url)
  expect(await screen.findByText('Link copiado.')).toBeTruthy()
})

it('respeita o cancelamento do compartilhamento e recorre à cópia manual quando ambas as APIs falham', async () => {
  const user = userEvent.setup()
  const share = vi.fn().mockRejectedValueOnce(new DOMException('Cancelado', 'AbortError')).mockRejectedValueOnce(new DOMException('Bloqueado', 'NotAllowedError'))
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Bloqueado'))
  setShare(share)
  render(<ServiceShare name={name} url={url} />)
  const button = screen.getByRole('button', { name: 'Compartilhar serviço' })
  await user.click(button)
  await waitFor(() => expect(button).toHaveProperty('disabled', false))
  expect(copy).not.toHaveBeenCalled()
  await user.click(button)
  const field = await screen.findByRole('textbox', { name: 'Link do serviço' }) as HTMLInputElement
  expect(copy).toHaveBeenCalledWith(url)
  expect(field.value).toBe(url)
  expect(document.activeElement).toBe(field)
  expect(field.selectionStart).toBe(0)
  expect(field.selectionEnd).toBe(url.length)
})
