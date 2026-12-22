import { expect, it } from 'vitest'
import { quoteMessage, whatsappLink, whatsappQuote } from './whatsapp'

it.each([
  ['(11) 91234-5678', '5511912345678'],
  ['  +55 (11) 91234-5678  ', '5511912345678'],
  ['5511912345678', '5511912345678'],
  ['0055 11 91234-5678', '5511912345678'],
  ['11 3456-7890', '551134567890'],
  ['+1 (202) 555-0123', '12025550123'],
  ['447911123456', '447911123456'],
])('normaliza %s para o padrão internacional', (input, digits) => {
  expect(whatsappLink(input)).toBe('https://wa.me/' + digits)
})

it.each([undefined, '', '   ', '123', '99999-9999', '00000000000', '+999123456789', '+55 11 01234-5678', '+55 011 91234-5678', '11 91234-5678 ramal 1', '5511912345678?text=test', '+1234567890123456'])('oculta ações para número inválido ou ausente (%s)', (input) => {
  expect(whatsappQuote(input)).toBeUndefined()
})

it('preserva acentos, símbolos, emojis, quebras de linha e URLs na mensagem editável', () => {
  const name = 'Lâmpada LED 12 W — 2,5 mm² & 20% + 💡 #1?'
  const url = 'https://example.test/produtos/lampada?cor=âmbar&ref=A+B#foto'
  const quote = whatsappQuote('+55 11 91234-5678', { kind: 'product', name, url })!
  const destination = new URL(quote.href)
  expect(destination.origin).toBe('https://wa.me')
  expect(destination.pathname).toBe('/5511912345678')
  expect([...destination.searchParams.keys()]).toEqual(['text'])
  expect(destination.searchParams.get('text')).toBe(quote.message)
  expect(quote.message).toBe(`Olá, JDF! Gostaria de consultar o preço e a disponibilidade de ${name}.\n\nReferência: ${url}`)
})

it('prepara assuntos reutilizáveis com ou sem referência', () => {
  expect(quoteMessage()).toContain('pedir um orçamento.')
  expect(quoteMessage({ kind: 'product' })).toContain('preços e disponibilidade de produtos')
  expect(quoteMessage({ kind: 'category', name: 'Iluminação' })).toContain('categoria Iluminação')
  expect(quoteMessage({ kind: 'service', name: 'Manutenção elétrica' })).toContain('serviço Manutenção elétrica')
  expect(quoteMessage({ kind: 'portfolio', name: 'Quadro de distribuição', url: 'https://example.test/portfolio/quadro' })).toContain('trabalho Quadro de distribuição.\n\nReferência: https://example.test/portfolio/quadro')
  expect(quoteMessage({ kind: 'portfolio' })).toContain('trabalho semelhante')
})
