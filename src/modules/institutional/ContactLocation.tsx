import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy, MapPin, Navigation } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Textarea } from '@/shared/ui/textarea'
import { Spinner } from '@/shared/ui/spinner'
import { cn } from '@/shared/lib/utils'
import { contactMap } from './contact-map'

function CopyAddress({ address }: { address: string }) {
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle')
  const manual = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (state === 'manual') {
      manual.current?.focus()
      manual.current?.select()
    }
  }, [state])

  async function copy() {
    setState('copying')
    try {
      await navigator.clipboard.writeText(address)
      setState('copied')
    } catch { setState('manual') }
  }

  return <>
    <Button variant="outline" loading={state === 'copying'} onClick={() => void copy()}>
      {state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} Copiar endereço
    </Button>
    {state === 'manual' && <div className="basis-full min-w-0">
      <Textarea ref={manual} label="Endereço para copiar" readOnly value={address} rows={4} />
    </div>}
    <p role="status" className={state === 'copied' || state === 'manual' ? 'basis-full text-body-sm text-muted-foreground' : 'sr-only'}>
      {state === 'copied' ? 'Endereço copiado.' : state === 'manual' ? 'Cópia automática indisponível. Copie o endereço selecionado.' : ''}
    </p>
  </>
}

function InteractiveMap({ src }: { src: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'delayed'>('idle')
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    if (state !== 'loading') return
    frame.current?.focus()
    const timer = window.setTimeout(() => setState('delayed'), 12_000)
    return () => window.clearTimeout(timer)
  }, [state])

  return <div className="contact-map">
    {state !== 'idle' ? <>
      <iframe ref={frame} title="Mapa interativo da localização da JDF" src={src} loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => setState('ready')} />
      {(state === 'loading' || state === 'delayed') && <p role="status" className="contact-map-notice">
        {state === 'loading' ? <><Spinner /> Carregando mapa…</> : 'O mapa está demorando. Use o link externo se necessário.'}
      </p>}
    </>
      : <div className="contact-map-preview on-brand">
        <span className="contact-map-pin" aria-hidden="true"><MapPin strokeWidth={1.6} /></span>
        <Button size="lg" onClick={() => setState('loading')}>Carregar mapa interativo</Button>
        <p className="text-caption text-brand-muted">Mapa fornecido pelo OpenStreetMap.</p>
      </div>}
  </div>
}

export function ContactLocation({ address, mapHref }: { address?: string; mapHref?: string }) {
  const { external, routeHref, embedHref } = contactMap(address, mapHref)
  return <section id="localizacao" className="contact-location" aria-labelledby="contact-location-title">
    <div className="contact-location-info">
      <div className="contact-section-heading"><MapPin aria-hidden="true" /><h2 id="contact-location-title">Localização</h2></div>
      {address && <p className="contact-address whitespace-pre-line wrap-anywhere">{address}</p>}
      <div className="contact-location-actions">
        {routeHref && <a href={routeHref} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: 'lg' })}>
          <Navigation aria-hidden="true" /> Abrir rotas <ArrowUpRight aria-hidden="true" />
        </a>}
        {address && <CopyAddress key={address} address={address} />}
      </div>
    </div>
    {embedHref && <InteractiveMap key={embedHref} src={embedHref} />}
    {external && <a className={cn(buttonVariants({ variant: 'link' }), 'contact-external-map')} href={external} target="_blank" rel="noopener noreferrer">
      Abrir mapa em outra aba <ArrowUpRight aria-hidden="true" />
    </a>}
  </section>
}
