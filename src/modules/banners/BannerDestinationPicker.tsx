import { useState } from 'react'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { contactDigits } from '@/modules/company-settings/settings-links'
import { bannerLimits, safeBannerDestination } from './banner-model'

const internalPages = [
  { value: '/', label: 'Página inicial' },
  { value: '/sobre', label: 'Sobre a JDF' },
  { value: '/servicos', label: 'Serviços' },
  { value: '/portfolio', label: 'Portfólio' },
  { value: '/contato', label: 'Contato' },
  { value: '/produtos', label: 'Produtos', catalog: true },
  { value: '/orcamento', label: 'Orçamento', catalog: true },
] as const

export function whatsappBannerDestination(number: string | undefined) {
  const digits = contactDigits(number)
  return digits ? 'https://wa.me/' + digits : undefined
}

type Props = {
  destination: string
  whatsapp?: string
  settingsLoading: boolean
  catalogEnabled: boolean
  error?: string
  onChange: (value: string, grouped?: boolean) => void
}

export function BannerDestinationPicker({ destination, whatsapp, settingsLoading, catalogEnabled, error, onChange }: Props) {
  const [customValue, setCustomValue] = useState<string | null>(null)
  const configuredWhatsapp = whatsappBannerDestination(whatsapp)
  const knownPage = internalPages.some((page) => page.value === destination)
  const savedInternal = !knownPage && destination.startsWith('/') && Boolean(safeBannerDestination(destination))
  const selected = customValue === destination ? 'custom' : destination === '' ? ''
    : knownPage ? destination : destination === configuredWhatsapp ? 'whatsapp' : savedInternal ? 'saved-internal' : 'custom'
  const custom = selected === 'custom'

  function select(value: string) {
    if (value === 'custom') {
      setCustomValue(destination)
      return
    }
    setCustomValue(null)
    if (value === 'saved-internal') return
    if (value === 'whatsapp') {
      if (configuredWhatsapp) onChange(configuredWhatsapp)
      return
    }
    onChange(value)
  }

  return <div className="space-y-3">
    <Select label="Destino do botão" name="banner-destination-choice" value={selected}
      error={custom ? undefined : error} onChange={(event) => select(event.target.value)}>
      <option value="">Sem botão</option>
      <optgroup label="Páginas da JDF">
        {internalPages.map((page) => <option key={page.value} value={page.value}>
          {page.label}{'catalog' in page && !catalogEnabled ? ' (catálogo desativado)' : ''}
        </option>)}
        {savedInternal && <option value="saved-internal">{destination}</option>}
      </optgroup>
      <option value="whatsapp" disabled={!configuredWhatsapp}>
        {configuredWhatsapp ? 'WhatsApp da loja' : settingsLoading ? 'WhatsApp (carregando…)' : 'WhatsApp (configure o número)'}
      </option>
      <option value="custom">Endereço personalizado</option>
    </Select>
    {custom && <Input label="Endereço personalizado" name="banner-destination" maxLength={bannerLimits.destination} value={destination}
      placeholder="https://… ou /servicos/…" hint="Use uma URL HTTPS ou uma rota pública da JDF." error={error}
      autoCapitalize="none" spellCheck={false} onChange={(event) => {
        setCustomValue(event.target.value)
        onChange(event.target.value, true)
      }} />}
    {selected === 'whatsapp' && <p className="text-caption text-muted-foreground">O botão abre uma conversa com o número cadastrado nas configurações da loja.</p>}
  </div>
}
