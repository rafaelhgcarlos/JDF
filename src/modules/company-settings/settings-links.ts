export function safeHttps(value: string | undefined) {
  if (!value || value.length > 2048 || !/^https:\/\/[^/\s\\][^\s\\]*$/.test(value)) return
  try {
    const url = new URL(value)
    if (/^(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(url.hostname)
      && !url.username && !url.password) return value
  } catch {
    return
  }
}

export const addressLabels = {
  street: 'Rua', number: 'Número', extra: 'Complemento', neighborhood: 'Bairro', city: 'Cidade', state: 'Estado', cep: 'CEP',
} as const

type AddressFields = Record<keyof typeof addressLabels, string>

export function parseLabeledAddress(value: string): AddressFields | null {
  const address = { cep: '', street: '', number: '', extra: '', neighborhood: '', city: '', state: '' }
  if (!value.trim()) return address
  const keys = Object.keys(addressLabels) as (keyof AddressFields)[]
  for (const line of value.split('\n')) {
    const separator = line.indexOf(': ')
    const key = keys.find((item) => addressLabels[item] === line.slice(0, separator))
    if (separator < 0 || !key || address[key]) return null
    address[key] = line.slice(separator + 2)
    if (!address[key]) return null
  }
  return address
}

export function displayAddress(value: string) {
  const address = parseLabeledAddress(value)
  if (!address) return value
  const { street, number, extra, neighborhood, city, state, cep } = address
  return [
    [street, number].filter(Boolean).join(', '),
    extra,
    [neighborhood, [city, state].filter(Boolean).join(' - ')].filter(Boolean).join(' · '),
    cep && 'CEP ' + cep,
  ].filter(Boolean).join('\n')
}

export function contactDigits(value: string | undefined) {
  if (!value || !/^\+?[\d ().-]+$/.test(value)) return
  const digits = value.replace(/\D/g, '')
  if (value.startsWith('+') && !digits.startsWith('55')) return /^[1-9]\d{7,14}$/.test(digits) ? digits : undefined
  const local = (digits.length === 12 || digits.length === 13) && digits.startsWith('55') ? digits.slice(2) : digits
  return /^[1-9]\d[2-9]\d{7,8}$/.test(local) ? '55' + local : undefined
}
