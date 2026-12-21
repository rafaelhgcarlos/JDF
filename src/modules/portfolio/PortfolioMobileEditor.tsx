import { useEffect, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ChevronRight, ImagePlus } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Button, IconButton } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import type { ContentStatus } from '@/types/firebase'
import { PortfolioStatus } from './PortfolioStatus'
import { portfolioPhotos, slotsForLayout } from './portfolio-model'
import type { PortfolioFields, PortfolioStatus as WorkStatus } from './portfolio-model'

export type PortfolioStep = 1 | 2

type Props = {
  step: PortfolioStep
  fields: PortfolioFields
  status: WorkStatus
  layoutPicker: ReactNode
  photoStage: ReactNode
  properties: ReactNode
  unusedPhotos: boolean
  disabled: boolean
  dirty: boolean
  saving: ContentStatus | null
  failure: string
  onBack: () => void
  onContinue: () => void
  onEditPhotos: () => void
  onDraft: () => void
  onPublish: () => void
}

function PublicationPhotos({ fields, status, disabled, onEdit }: {
  fields: PortfolioFields; status: WorkStatus; disabled: boolean; onEdit: () => void
}) {
  const slots = slotsForLayout(fields.layout)
  const count = portfolioPhotos(fields).length
  return <div className="flex min-w-0 items-center gap-3 border-b border-border pb-4">
    <div aria-hidden="true" className={cn('grid h-16 w-20 shrink-0 overflow-hidden rounded-control bg-muted', slots.length > 1 && 'grid-cols-2 divide-x divide-border')}>
      {slots.map((slot) => {
        const image = fields[slot]
        return image ? <img key={slot} src={image.url} alt="" className="size-full min-w-0 object-cover" />
          : <div key={slot} className="grid min-w-0 place-items-center text-muted-foreground"><ImagePlus className="size-5" /></div>
      })}
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <p className="text-label font-semibold">{fields.layout === 'single' ? 'Foto única' : 'Antes e depois'}</p>
      <p className="text-caption text-muted-foreground">{count} de {slots.length} {slots.length === 1 ? 'foto' : 'fotos'}</p>
      <PortfolioStatus status={status} />
    </div>
    <Button variant="ghost" size="sm" aria-label="Editar fotografias" className="shrink-0 px-2 text-interactive whitespace-nowrap" disabled={disabled} onClick={onEdit}>Editar</Button>
  </div>
}

export function PortfolioMobileEditor({ step, fields, status, layoutPicker, photoStage, properties, unusedPhotos, disabled, dirty, saving, failure,
  onBack, onContinue, onEditPhotos, onDraft, onPublish }: Props) {
  const shell = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const reduceMotion = useReducedMotion()
  const photoCount = portfolioPhotos(fields).length
  const incomplete = photoCount < slotsForLayout(fields.layout).length

  useLayoutEffect(() => {
    if (content.current) content.current.scrollTop = 0
    heading.current?.focus({ preventScroll: true })
  }, [step])

  // The visual viewport also shrinks when a virtual keyboard overlays the page.
  useEffect(() => {
    const element = shell.current
    const viewport = window.visualViewport
    if (!element || !viewport) return
    let frame = 0
    let previousHeight = viewport.height
    function resize() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!element || !viewport) return
        if (viewport.scale !== 1) {
          element.style.removeProperty('--portfolio-viewport-height')
          element.style.removeProperty('--portfolio-viewport-top')
          return
        }
        element.style.setProperty('--portfolio-viewport-height', viewport.height + 'px')
        element.style.setProperty('--portfolio-viewport-top', viewport.offsetTop + 'px')
        const focused = document.activeElement
        if (viewport.height < previousHeight && focused instanceof HTMLElement && content.current?.contains(focused)
          && focused.matches('input, textarea, select')) focused.scrollIntoView({ block: 'nearest' })
        previousHeight = viewport.height
      })
    }
    resize()
    viewport.addEventListener('resize', resize)
    viewport.addEventListener('scroll', resize)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', resize)
      viewport.removeEventListener('scroll', resize)
    }
  }, [])

  return <div ref={shell} className="portfolio-mobile-editor">
    <header className="portfolio-mobile-header grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 border-b border-border bg-surface">
      <IconButton label={step === 1 ? 'Voltar ao portfólio' : 'Voltar para fotografias'} disabled={disabled} onClick={onBack}><ArrowLeft aria-hidden="true" className="size-5" /></IconButton>
      <h1 ref={heading} tabIndex={-1} id="portfolio-mobile-heading" className="min-w-0 text-center text-h5">{step === 1 ? 'Fotografias' : 'Publicação'}</h1>
      <div aria-label={'Etapa ' + step + ' de 2'} className="flex flex-col items-center gap-1 text-caption font-semibold text-muted-foreground">
        <span aria-hidden="true">{step}/2</span>
        <span aria-hidden="true" className="flex w-8 gap-1"><span className="h-1 flex-1 rounded-full bg-primary" /><span className={cn('h-1 flex-1 rounded-full', step === 2 ? 'bg-primary' : 'bg-border')} /></span>
      </div>
    </header>
    <div ref={content} data-step={step === 1 ? 'photos' : 'publication'} className="portfolio-mobile-content">
      <motion.div key={step} initial={reduceMotion ? false : { x: step === 2 ? 24 : -24, opacity: 0.6 }}
        animate={{ x: 0, opacity: 1 }} transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
        className={cn('min-w-0', step === 1 ? 'flex min-h-full flex-col' : 'space-y-4')}>
        {step === 1 ? <>
          <div className="portfolio-mobile-picker">{layoutPicker}</div>
          <div className={cn('portfolio-mobile-workspace flex min-w-0 flex-1 flex-col gap-3', photoCount === 0 ? 'portfolio-mobile-workspace-empty' : 'justify-center bg-muted/45')}>
            {photoStage}
            <p className="px-3 text-center text-body-sm text-muted-foreground">
              {incomplete ? 'Você também pode continuar e salvar um rascunho.' : fields.layout === 'comparison' ? 'Deslize o divisor para comparar as fotos.' : 'Use as ações abaixo da foto para editar.'}
            </p>
            {unusedPhotos && <p className="text-center text-caption text-muted-foreground">Ao salvar, somente as fotos do formato escolhido serão mantidas.</p>}
          </div>
        </> : <>
          <PublicationPhotos fields={fields} status={status} disabled={disabled} onEdit={onEditPhotos} />
          {properties}
        </>}
      </motion.div>
    </div>
    <footer className="portfolio-mobile-footer border-t border-border bg-surface">
      {failure && <p role="alert" className="mb-2 text-body-sm text-destructive-text">{failure}</p>}
      {step === 1 ? <Button size="lg" disabled={disabled} className="w-full justify-center whitespace-nowrap" onClick={onContinue}>Continuar <ChevronRight aria-hidden="true" /></Button>
        : <>
          <p role="status" className={cn('text-caption text-muted-foreground', dirty || saving ? 'mb-1.5' : 'sr-only')}>{saving ? 'Salvando…' : dirty ? 'Alterações pendentes' : 'Sem alterações'}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="min-w-0 px-2 whitespace-nowrap" disabled={disabled} loading={saving === 'DRAFT'} onClick={onDraft}>{saving === 'DRAFT' ? 'Salvando…' : 'Salvar rascunho'}</Button>
            <Button className="min-w-0 px-2 whitespace-nowrap" disabled={disabled} loading={saving === 'PUBLISHED'} onClick={onPublish}>{saving === 'PUBLISHED' ? 'Salvando…' : status === 'PUBLISHED' ? 'Salvar publicação' : 'Publicar'}</Button>
          </div>
        </>}
    </footer>
  </div>
}
