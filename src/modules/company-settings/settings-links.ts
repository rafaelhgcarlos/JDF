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

export function contactDigits(value: string | undefined) {
  if (!value || !/^\+?[\d ().-]+$/.test(value)) return
  const digits = value.replace(/\D/g, '')
  if (value.startsWith('+') && !digits.startsWith('55')) return /^[1-9]\d{7,14}$/.test(digits) ? digits : undefined
  const local = (digits.length === 12 || digits.length === 13) && digits.startsWith('55') ? digits.slice(2) : digits
  return /^[1-9]\d[2-9]\d{7,8}$/.test(local) ? '55' + local : undefined
}
