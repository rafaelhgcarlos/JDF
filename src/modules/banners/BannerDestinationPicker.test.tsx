import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { BannerDestinationPicker, whatsappBannerDestination } from './BannerDestinationPicker'

afterEach(cleanup)

function Picker({ initial = '', whatsapp }: { initial?: string; whatsapp?: string }) {
  const [destination, setDestination] = useState(initial)
  return <>
    <BannerDestinationPicker destination={destination} whatsapp={whatsapp} settingsLoading={false} catalogEnabled={false} onChange={setDestination} />
    <output aria-label="Destino salvo">{destination}</output>
  </>
}

it('seleciona uma página interna, o WhatsApp cadastrado e um endereço personalizado', async () => {
  const user = userEvent.setup()
  render(<Picker whatsapp="(11) 91234-5678" />)
  const selector = screen.getByLabelText('Destino do botão')
  await user.selectOptions(selector, '/servicos')
  expect(screen.getByLabelText('Destino salvo').textContent).toBe('/servicos')
  await user.selectOptions(selector, 'whatsapp')
  expect(screen.getByLabelText('Destino salvo').textContent).toBe('https://wa.me/5511912345678')
  await user.selectOptions(selector, 'custom')
  const custom = screen.getByLabelText('Endereço personalizado')
  await user.clear(custom)
  await user.type(custom, 'https://example.test/campanha')
  expect(screen.getByLabelText('Destino salvo').textContent).toBe('https://example.test/campanha')
  await user.selectOptions(selector, '')
  expect(screen.getByLabelText('Destino salvo').textContent).toBe('')
  expect(screen.queryByLabelText('Endereço personalizado')).toBeNull()
})

it('preserva um destino interno legado e desabilita o WhatsApp sem número válido', () => {
  render(<Picker initial="/servicos/servico-ficticio" />)
  expect(screen.getByRole('option', { name: '/servicos/servico-ficticio' }).getAttribute('value')).toBe('saved-internal')
  expect(screen.getByLabelText('Destino salvo').textContent).toBe('/servicos/servico-ficticio')
  expect(screen.getByRole('option', { name: 'WhatsApp (configure o número)' })).toHaveProperty('disabled', true)
  expect(whatsappBannerDestination('não configurado')).toBeUndefined()
})
