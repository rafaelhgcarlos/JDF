import { browserOrigin } from '@/app/public-content'
import { useState } from 'react'
import { ArrowUpRight, Camera, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import lightning from '@/assets/brand/jdf-lightning-isolated.webp'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { ResponsivePhoto } from '@/shared/ui/responsive-photo'
import { buttonVariants } from '@/shared/ui/button-variants'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import type { PublicImage } from '@/types/firebase'
import type { InstitutionalSlide } from './institutional-model'
import { lines } from './institutional-model'

function Artwork() {
  return <div className="institutional-brand-art on-brand">
    <img src={lightning} width={188} height={443} alt="" className="institutional-lightning" />
  </div>
}

function SectionPhoto({ image, cover = false, priority = false }: { image: PublicImage; cover?: boolean; priority?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed) return cover ? <Artwork /> : null
  return <div className="institutional-photo">
    <ResponsivePhoto image={image} alt={image.alt} sizes="(min-width: 1024px) 70vw, 100vw" priority={priority} onUnavailable={() => setFailed(true)} />
  </div>
}

function Text({ value }: { value?: string }) {
  return value?.trim() ? <p className="institutional-text">{value}</p> : null
}

function List({ title, value }: { title: string; value: string }) {
  const entries = lines(value)
  if (!entries.length) return null
  return <div className="institutional-list-group"><h3>{title}</h3><ul className="institutional-list">
    {entries.map((entry, index) => <li key={index}>{entry}</li>)}
  </ul></div>
}

function TextBlock({ title, value }: { title: string; value: string }) {
  return value.trim() ? <div className="institutional-list-group"><h3>{title}</h3><Text value={value} /></div> : null
}

function ContactClosing({ slide }: { slide: InstitutionalSlide }) {
  const { contact } = slide
  if (!contact) return null
  const qr = contact.whatsapp?.href ?? (slide.contactHref ? new URL(slide.contactHref, browserOrigin).href : undefined)
  return <div className="institutional-closing-grid">
    <div className="institutional-contact-actions">
      {contact.whatsapp && <a href={contact.whatsapp.href} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: 'lg' })}><WhatsAppIcon /> WhatsApp · {contact.whatsapp.label}</a>}
      {contact.phone && <a href={contact.phone.href} className={buttonVariants({ variant: 'outline' })}><Phone aria-hidden="true" /> {contact.phone.label}</a>}
      {contact.instagram && <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}><Camera aria-hidden="true" /> Instagram</a>}
      {contact.facebook && <a href={contact.facebook} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>Facebook</a>}
      {contact.address && <Text value={contact.address} />}
      {slide.contactHref && <Link to={slide.contactHref} className="institutional-text-link">Todos os canais de contato <ArrowUpRight aria-hidden="true" /></Link>}
    </div>
    {qr && <a href={qr} className="institutional-qr" aria-label="Abrir contato da JDF" target="_blank" rel="noopener noreferrer">
      <QRCodeSVG value={qr} size={192} marginSize={4} level="M" title="QR Code de contato da JDF" />
      <span>Escaneie para falar com a JDF</span>
    </a>}
  </div>
}

function SectionBody({ slide }: { slide: InstitutionalSlide }) {
  switch (slide.id) {
    case 'company': return <><Text value={slide.companyDescription} /><Text value={slide.body} /><TextBlock title="Nossa história" value={slide.details} /><List title="Marcos" value={slide.items} /></>
    case 'offer': return <><Text value={slide.body} /><List title="Materiais" value={slide.items} /><TextBlock title="Especialidades" value={slide.details} />
      {Boolean(slide.services?.length) && <div className="institutional-list-group"><h3>Serviços</h3><ul className="institutional-service-list">{slide.services!.map((service) => <li key={service.id}><Link to={'/servicos/' + service.slug}>{service.name}<ArrowUpRight aria-hidden="true" /></Link></li>)}</ul></div>}</>
    case 'purpose': return <div className="institutional-purpose"><TextBlock title="Missão" value={slide.body} /><TextBlock title="Visão" value={slide.details} /><List title="Valores" value={slide.items} /></div>
    case 'segments': return <><Text value={slide.body} /><List title="Segmentos atendidos" value={slide.items} /><List title="Diferenciais" value={slide.details} /></>
    case 'safety': return <><Text value={slide.body} /><List title="Qualificações" value={slide.details} /><List title="Certificações" value={slide.items} /></>
    case 'partners': return <><Text value={slide.body} /><List title="Clientes" value={slide.items} /><List title="Parceiros" value={slide.details} /></>
    case 'projects': return <><Text value={slide.body} /><Text value={slide.details} /><List title="Realizações" value={slide.items} />
      {Boolean(slide.projects?.length) && <div className="institutional-projects">{slide.projects!.map((work) => {
        const photo = work.photos.find(({ slot }) => slot === 'afterImage') ?? work.photos[0]
        return <Link key={work.id} to={'/portfolio?trabalho=' + encodeURIComponent(work.id)} className="institutional-project">
          {photo && <ResponsivePhoto image={photo.image} alt={photo.image.alt} sizes="(min-width: 768px) 33vw, 90vw" />}
          <span>{work.title}<ArrowUpRight aria-hidden="true" /></span>
        </Link>
      })}</div>}</>
    case 'contact': return <><Text value={slide.body} /><Text value={slide.details} /><List title="Atendimento" value={slide.items} /><ContactClosing slide={slide} /></>
    default: return <><Text value={slide.body} /><Text value={slide.details} /><List title="Apresentação" value={slide.items} /></>
  }
}

export function InstitutionalSection({ slide, mode = 'page' }: { slide: InstitutionalSlide; mode?: 'page' | 'slide' }) {
  const cover = slide.id === 'cover'
  return <section className="institutional-section" data-kind={slide.id} data-mode={mode} data-reverse={Boolean(slide.reverse)}
    data-has-image={Boolean(slide.image || cover)} aria-label={slide.heading}>
    {cover ? <>
      <div className="institutional-cover-media">{slide.image ? <SectionPhoto key={slide.image.url} image={slide.image} cover priority /> : <Artwork />}</div>
      <div className="institutional-cover-signature"><BrandLogo variant="orange" surface="institutional" size="lg" decorative /></div>
      <div className="institutional-cover-copy on-brand">
        <h2 className="institutional-company-name">{slide.name}</h2>
        <p className="institutional-hero-title">{slide.heading}</p>
        <SectionBody slide={slide} />
      </div>
    </> : <>
      <div className="institutional-section-copy">
        <h2 className="institutional-section-title">{slide.heading}</h2>
        <SectionBody slide={slide} />
      </div>
      {slide.image && <SectionPhoto key={slide.image.url} image={slide.image} priority={mode === 'slide'} />}
    </>}
  </section>
}
