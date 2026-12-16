import { Clock3, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react'
import type { ReactNode } from 'react'
import { contactDigits, displayAddress, safeHttps } from './settings-links'
import type { SettingsValues } from './settings-model'

export function BusinessContact({ settings, preview = false }: { settings: SettingsValues; preview?: boolean }) {
  if (settings.sections?.contact === false) return null
  const { phone, whatsapp, address, hours, mapUrl, socialLinks } = settings
  const map = safeHttps(mapUrl)
  const instagram = safeHttps(socialLinks?.instagram)
  const facebook = safeHttps(socialLinks?.facebook)
  if (!phone && !whatsapp && !address && !hours && !map && !instagram && !facebook) return null

  function link(label: string, url: string | undefined, icon?: ReactNode) {
    const content = <>{icon}<span className="min-w-0 wrap-anywhere">{label}</span></>
    const layout = 'inline-flex min-w-0 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0'
    return preview || !url ? <span className={layout}>{content}</span> : (
      <a href={url} className={layout + ' min-h-11 rounded-sm underline underline-offset-4'}>
        {content}
      </a>
    )
  }

  const telephone = contactDigits(phone)
  const message = contactDigits(whatsapp)
  return (
    <div className="grid min-w-0 justify-items-start gap-2 text-body-sm">
      {phone && link(phone, telephone && 'tel:+' + telephone, <Phone aria-hidden="true" />)}
      {whatsapp && link('WhatsApp · ' + whatsapp, message && 'https://wa.me/' + message, <MessageCircle aria-hidden="true" />)}
      {address && <p className="flex gap-2 whitespace-pre-line wrap-anywhere"><MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{displayAddress(address)}</p>}
      {map && link('Ver no Google Maps', map, <ExternalLink aria-hidden="true" />)}
      {hours && <p className="flex gap-2 whitespace-pre-line wrap-anywhere"><Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{hours}</p>}
      {(instagram || facebook) && (
        <div className="flex flex-wrap gap-x-4">
          {instagram && link('Instagram', instagram)}
          {facebook && link('Facebook', facebook)}
        </div>
      )}
    </div>
  )
}
