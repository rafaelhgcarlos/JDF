import { useEffect, useRef, useState } from 'react'
import { Copy, Share2 } from 'lucide-react'
import { Button, IconButton } from './button'
import { Input } from './input'

type ShareState = 'idle' | 'sharing' | 'copying' | 'copied' | 'manual'

export function ShareLink({ name, url, subject, compact = false }: {
  name: string; url: string; subject: 'serviço' | 'trabalho'; compact?: boolean
}) {
  const [state, setState] = useState<ShareState>('idle')
  const manualLink = useRef<HTMLInputElement>(null)
  const supportsShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const busy = state === 'sharing' || state === 'copying'
  const context = subject === 'trabalho' ? ': ' + name : ''
  const shareLabel = (supportsShare ? 'Compartilhar ' + subject : 'Copiar link do ' + subject) + context
  const copyLabel = 'Copiar link do ' + subject + context

  useEffect(() => {
    if (state === 'manual') {
      manualLink.current?.focus()
      manualLink.current?.select()
    }
  }, [state])

  async function copyLink() {
    setState('copying')
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch { setState('manual') }
  }

  async function share() {
    const data = { title: `${name} | JDF`, url }
    try {
      if (!supportsShare || navigator.canShare?.(data) === false) {
        await copyLink()
        return
      }
      setState('sharing')
      await navigator.share(data)
      setState('idle')
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError') setState('idle')
      else await copyLink()
    }
  }

  return <>
    <div className="service-share-actions flex flex-wrap items-center gap-1">
      <Button variant={compact ? 'ghost' : 'outline'} size={compact ? 'icon' : 'sm'} aria-label={shareLabel}
        title={compact ? shareLabel : undefined} loading={state === 'sharing' || (!supportsShare && state === 'copying')}
        disabled={busy} onClick={share} className="service-share-trigger min-h-11 rounded-control">
        {supportsShare ? <Share2 aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {!compact && (supportsShare ? 'Compartilhar' : 'Copiar link')}
      </Button>
      {supportsShare && <IconButton variant={compact ? 'ghost' : 'outline'} label={copyLabel} title="Copiar link"
        loading={state === 'copying'} disabled={busy} onClick={copyLink}><Copy aria-hidden="true" /></IconButton>}
    </div>
    {state === 'manual' && <div className="basis-full min-w-0">
      <Input ref={manualLink} label={'Link do ' + subject} value={url} readOnly hint="Selecione e copie o endereço para compartilhar." />
    </div>}
    <p role="status" className={state === 'copied' ? 'basis-full text-body-sm font-medium text-success' : 'sr-only'}>
      {state === 'copied' ? 'Link copiado.' : state === 'manual' ? 'Cópia automática indisponível. Copie o endereço selecionado.'
        : state === 'copying' ? 'Copiando link…' : state === 'sharing' ? 'Abrindo compartilhamento…' : ''}
    </p>
  </>
}
