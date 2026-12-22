import { contactDigits } from '@/modules/company-settings/settings-links'

export type QuoteSubject = {
  kind: 'general' | 'product' | 'category' | 'service' | 'portfolio'
  name?: string
  url?: string
}

export function whatsappLink(number: string | undefined, text?: string) {
  const digits = contactDigits(number)
  if (!digits) return
  const query = text ? '?' + new URLSearchParams({ text }).toString().replace(/\+/g, '%20') : ''
  return `https://wa.me/${digits}${query}`
}

export function quoteMessage({ kind, name, url }: QuoteSubject = { kind: 'general' }) {
  const title = name?.trim()
  const subjects = {
    general: 'Gostaria de pedir um orçamento.',
    product: title ? `Gostaria de consultar o preço e a disponibilidade de ${title}.` : 'Gostaria de consultar preços e disponibilidade de produtos.',
    category: title ? `Gostaria de consultar produtos da categoria ${title}.` : 'Gostaria de consultar produtos.',
    service: title ? `Gostaria de pedir um orçamento para o serviço ${title}.` : 'Gostaria de pedir um orçamento de serviços.',
    portfolio: title ? `Gostaria de pedir um orçamento inspirado no trabalho ${title}.` : 'Gostaria de pedir um orçamento para um trabalho semelhante aos do portfólio.',
  }
  return `Olá, JDF! ${subjects[kind]}${url?.trim() ? '\n\nReferência: ' + url.trim() : ''}`
}

export function whatsappQuote(number: string | undefined, subject?: QuoteSubject) {
  const message = quoteMessage(subject)
  const href = whatsappLink(number, message)
  return href ? { href, message } : undefined
}

export type WhatsAppQuote = NonNullable<ReturnType<typeof whatsappQuote>>
