import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChevronRight, Globe, Image, Images, ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import type { SlideImage } from 'yet-another-react-lightbox'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { listServices } from '@/modules/services/service-store'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { imageTypes } from '@/shared/images/image'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/shared/ui/sheet'
import { cn } from '@/shared/lib/utils'
import type { ContentStatus } from '@/types/firebase'
import { PortfolioPublication } from './PortfolioMedia'
import { PortfolioMobileEditor } from './PortfolioMobileEditor'
import type { PortfolioStep } from './PortfolioMobileEditor'
import { PortfolioPhotoStage } from './PortfolioPhotoStage'
import { PortfolioProperties } from './PortfolioProperties'
import type { PortfolioPropertyTab, RelatedServices } from './PortfolioProperties'
import { PortfolioStatus } from './PortfolioStatus'
import { photoSlots, portfolioFields, portfolioPhotos, portfolioStatus, replacePortfolioPhoto, slotsForLayout, validatePortfolio } from './portfolio-model'
import type { PortfolioErrors, PortfolioFields, PortfolioLayout, PortfolioSlot, PortfolioWork } from './portfolio-model'
import { getPortfolioWork, PortfolioSaveError, savePortfolioWork } from './portfolio-store'
import './portfolio-editor.css'

const base = '/admin/portfolio'
const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))
const PortfolioLightbox = lazy(() => import('./PortfolioLightbox').then(({ PortfolioLightbox }) => ({ default: PortfolioLightbox })))

type PhotoPanel = { slot: PortfolioSlot; initialFile?: File; recrop?: boolean }

function focusField(id: string, compact = false) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const field = document.getElementById(id)
    field?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: compact ? 'center' : 'nearest' })
  }))
}

function PortfolioEditor({ work, publishIntent }: { work?: PortfolioWork; publishIntent: boolean }) {
  const navigate = useNavigate()
  const { state } = useAdminAuth()
  const [fields, setFields] = useState(() => portfolioFields(work))
  const [baseline, setBaseline] = useState(fields)
  const [errors, setErrors] = useState<PortfolioErrors>(() => publishIntent ? validatePortfolio(fields, 'PUBLISHED') : {})
  const [failure, setFailure] = useState(publishIntent ? 'Complete os dados e confirme a autorização para publicar.' : '')
  const [services, setServices] = useState<RelatedServices>(null)
  const [attempt, setAttempt] = useState(0)
  const [tab, setTab] = useState<PortfolioPropertyTab>('details')
  const [selectedSlot, setSelectedSlot] = useState<PortfolioSlot>(() => slotsForLayout(fields.layout)[0])
  const [desktop, setDesktop] = useState(() => window.matchMedia?.('(min-width: 1280px)').matches ?? false)
  const [mobile, setMobile] = useState(() => window.matchMedia?.('(max-width: 767.98px)').matches ?? false)
  const [mobileStep, setMobileStep] = useState<PortfolioStep>(() => publishIntent && slotsForLayout(fields.layout).every((slot) => fields[slot]) ? 2 : 1)
  const [propertiesOpen, setPropertiesOpen] = useState(false)
  const propertyOrigin = useRef<HTMLElement | null>(null)
  const propertyTrigger = useRef<HTMLButtonElement>(null)
  const propertyFocus = useRef<string | null>(null)
  const [panel, setPanel] = useState<PhotoPanel | null>(null)
  const [cropFile, setCropFile] = useState<File | 'error' | null>(null)
  const [cropAttempt, setCropAttempt] = useState(0)
  const [lightbox, setLightbox] = useState<{ slides: SlideImage[]; index: number } | null>(null)
  const [removeSlot, setRemoveSlot] = useState<PortfolioSlot | null>(null)
  const [imageBusy, setImageBusy] = useState(false)
  const [saving, setSaving] = useState<ContentStatus | null>(null)
  const [confirmDraft, setConfirmDraft] = useState(false)
  const pending = useRef(false)
  const returnFocus = useRef<HTMLElement | null>(null)
  const photoFocus = useRef<PortfolioSlot | null>(null)
  const dirty = JSON.stringify(fields) !== JSON.stringify(baseline)
  const disabled = saving !== null || imageBusy
  const status = work ? portfolioStatus(work) : 'DRAFT'
  const serviceName = Array.isArray(services) ? services.find(({ id }) => id === fields.serviceId)?.name : undefined
  const panelImage = panel ? fields[panel.slot] : null
  const cropSource = panel?.recrop ? panelImage?.url : undefined

  useUnsavedChanges(dirty || imageBusy)
  useEffect(() => {
    let active = true
    void listServices().then((data) => {
      if (active) setServices(data.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')))
    }, () => { if (active) setServices('error') })
    return () => { active = false }
  }, [attempt])

  useEffect(() => {
    const media = window.matchMedia?.('(min-width: 1280px)')
    const compact = window.matchMedia?.('(max-width: 767.98px)')
    function resize(event: MediaQueryListEvent) {
      setDesktop(event.matches)
      if (event.matches) setPropertiesOpen(false)
    }
    function resizeMobile(event: MediaQueryListEvent) {
      setMobile(event.matches)
      if (event.matches) setPropertiesOpen(false)
    }
    media?.addEventListener('change', resize)
    compact?.addEventListener('change', resizeMobile)
    return () => {
      media?.removeEventListener('change', resize)
      compact?.removeEventListener('change', resizeMobile)
    }
  }, [])

  useEffect(() => {
    if (!cropSource) return
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch(cropSource, { signal: controller.signal, headers: { Accept: imageTypes.join(',') } })
        if (!response.ok) throw new Error('Imagem indisponível.')
        const blob = await response.blob()
        if (!imageTypes.includes(blob.type) || blob.size === 0 || blob.size > 20 * 1024 * 1024) throw new Error('Formato indisponível.')
        if (!controller.signal.aborted) setCropFile(new File([blob], 'fotografia', { type: blob.type }))
      } catch {
        if (!controller.signal.aborted) setCropFile('error')
      }
    })()
    return () => controller.abort()
  }, [cropSource, cropAttempt])

  function change<K extends keyof PortfolioFields>(field: K, value: PortfolioFields[K]) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFailure('')
  }

  function changeLayout(layout: PortfolioLayout) {
    if (layout === fields.layout) return
    setFields((current) => ({ ...current, layout, authorized: false }))
    setSelectedSlot(slotsForLayout(layout)[0])
    setErrors({})
    setFailure('')
  }

  function changePhoto(slot: PortfolioSlot, image: PortfolioFields[PortfolioSlot]) {
    setFields((current) => replacePortfolioPhoto(current, slot, image))
    setErrors((current) => ({ ...current, [slot]: undefined, authorized: undefined }))
    setFailure('')
  }

  function changeAlt(slot: PortfolioSlot, alt: string) {
    setFields((current) => {
      const image = current[slot]
      return image ? { ...current, [slot]: { ...image, alt } } : current
    })
    setErrors((current) => ({ ...current, [slot]: undefined }))
    setFailure('')
  }

  function rememberPhoto(slot: PortfolioSlot, trigger: HTMLElement) {
    returnFocus.current = trigger
    photoFocus.current = slot
  }

  function restorePhotoFocus() {
    requestAnimationFrame(() => {
      const target = returnFocus.current?.isConnected ? returnFocus.current : document.getElementById('portfolio-photo-' + photoFocus.current)
      target?.focus()
    })
  }

  function openPhoto(slot: PortfolioSlot, trigger: HTMLElement, initialFile?: File) {
    rememberPhoto(slot, trigger)
    setCropFile(null)
    setPanel({ slot, initialFile })
  }

  function cropPhoto(slot: PortfolioSlot, trigger: HTMLElement) {
    rememberPhoto(slot, trigger)
    setCropFile(null)
    setPanel({ slot, recrop: true })
  }

  function zoomPhoto(slot: PortfolioSlot, trigger: HTMLElement) {
    const photos = portfolioPhotos(fields)
    const index = photos.findIndex((photo) => photo.slot === slot)
    if (index < 0) return
    rememberPhoto(slot, trigger)
    const slides = photos.map(({ image, caption, label, slot: photoSlot }) => ({
      src: image.url, width: image.width, height: image.height, alt: image.alt,
      title: fields.title.trim() + (photoSlot === 'image' ? '' : ' · ' + label), description: caption || undefined,
    }))
    setLightbox({ slides, index })
  }

  function showProperties(nextTab: PortfolioPropertyTab, trigger?: HTMLElement, slot?: PortfolioSlot, id?: string) {
    setTab(nextTab)
    if (slot) setSelectedSlot(slot)
    if (mobile) {
      setMobileStep(2)
      if (id) focusField(id, true)
      return
    }
    if (desktop) {
      if (id) focusField(id)
      return
    }
    propertyOrigin.current = trigger ?? propertyTrigger.current
    if (propertiesOpen) {
      if (id) focusField(id)
    } else {
      propertyFocus.current = id ?? null
      setPropertiesOpen(true)
    }
  }

  function focusError(field: keyof PortfolioFields) {
    const slots = slotsForLayout(fields.layout)
    if (slots.includes(field as PortfolioSlot)) {
      const slot = field as PortfolioSlot
      if (fields[slot]) {
        showProperties('captions', undefined, slot, 'portfolio-' + slot + '-alt')
      } else {
        if (mobile) setMobileStep(1)
        focusField('portfolio-photo-' + slot, mobile)
      }
      return
    }
    const captionSlot = slots.find((slot) => photoSlots[slot].caption === field)
    if (captionSlot) showProperties('captions', undefined, captionSlot, 'portfolio-' + field)
    else showProperties('details', undefined, undefined, 'portfolio-' + field)
  }

  async function persist(next: ContentStatus) {
    if (pending.current || imageBusy) return
    const validation = validatePortfolio(fields, next)
    setErrors(validation)
    const first = Object.keys(validation)[0] as keyof PortfolioFields | undefined
    if (first) {
      setFailure('Revise os campos indicados antes de salvar.')
      focusError(first)
      return
    }
    pending.current = true
    setSaving(next)
    setFailure('')
    try {
      await savePortfolioWork(fields, next, work)
      flushSync(() => setBaseline(fields))
      toast.success(next === 'PUBLISHED' ? 'Trabalho publicado.' : 'Rascunho salvo.')
      void navigate(base)
    } catch (error) {
      setFailure(error instanceof PortfolioSaveError ? error.message : 'Não foi possível salvar. As alterações continuam no editor.')
    } finally {
      pending.current = false
      setSaving(null)
    }
  }

  const unusedPhotos = fields.layout === 'single' ? fields.beforeImage || fields.afterImage : fields.image
  function saveDraft() {
    if (status === 'PUBLISHED') setConfirmDraft(true)
    else void persist('DRAFT')
  }
  const properties = <PortfolioProperties fields={fields} errors={errors} services={services} onChange={change}
    onRetryServices={() => { setServices(null); setAttempt((value) => value + 1) }}
    onAltChange={changeAlt} tab={tab} onTabChange={setTab} disabled={disabled} mobile={mobile}
    selectedSlot={selectedSlot} onSelectSlot={setSelectedSlot} />
  const layoutPicker = <div role="group" aria-label="Formato das fotografias" className={mobile ? 'grid w-full grid-cols-2 gap-1 rounded-control bg-muted p-1' : 'inline-flex rounded-control border border-border bg-muted p-0.5'}>
    {([{ value: 'single', label: 'Foto única', icon: Image }, { value: 'comparison', label: 'Antes e depois', icon: Images }] as const).map(({ value, label, icon: Icon }) =>
      <Button key={value} variant="ghost" size="sm" disabled={disabled} aria-pressed={fields.layout === value}
        className={cn(mobile ? 'min-w-0 gap-1 px-1 text-label whitespace-nowrap' : 'gap-1.5 px-2 text-caption sm:px-3 sm:text-label', fields.layout === value && 'bg-surface text-interactive shadow-raised')}
        onClick={() => changeLayout(value)}><Icon aria-hidden="true" className={mobile ? 'hidden min-[360px]:block' : 'max-sm:hidden'} /> {label}</Button>)}
  </div>
  const photoStage = <PortfolioPhotoStage key={fields.layout} fields={fields} errors={errors} disabled={disabled} mobile={mobile} onOpen={openPhoto}
    onCrop={cropPhoto} onZoom={zoomPhoto} onRemove={(slot, trigger) => { rememberPhoto(slot, trigger); setRemoveSlot(slot) }}
    onCaptions={(slot, trigger) => showProperties('captions', trigger, slot, 'portfolio-' + photoSlots[slot].caption)} />
  return <section aria-labelledby={mobile ? 'portfolio-mobile-heading' : 'portfolio-editor-title'} className={mobile ? undefined : 'space-y-3 sm:space-y-4'}>
    {mobile ? <PortfolioMobileEditor step={mobileStep} fields={fields} status={status} layoutPicker={layoutPicker} photoStage={photoStage} properties={properties}
      unusedPhotos={Boolean(unusedPhotos)} disabled={disabled} dirty={dirty} saving={saving} failure={failure}
      onBack={() => { if (mobileStep === 2) setMobileStep(1); else void navigate(base) }}
      onContinue={() => setMobileStep(2)} onEditPhotos={() => setMobileStep(1)} onDraft={saveDraft} onPublish={() => void persist('PUBLISHED')} /> : <>
    <div className="flex flex-col gap-1 sm:flex-row-reverse sm:items-center sm:justify-between sm:gap-4">
      <nav aria-label="Localização no painel" className="flex min-h-7 min-w-0 items-center gap-2 text-caption text-muted-foreground sm:max-w-[45%]">
        <Link to={base} className="inline-flex min-h-7 shrink-0 items-center rounded-control px-1 font-semibold hover:text-interactive hover:underline">Portfólio</Link>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
        <span aria-current="page" className="truncate">{work?.title ?? 'Novo trabalho'}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="portfolio-editor-title" className="text-h2">{work ? 'Editar trabalho' : 'Novo trabalho'}</h2>
        <PortfolioStatus status={status} />
      </div>
    </div>
    <div className="grid min-w-0 items-start gap-3 sm:gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(350px,410px)]">
      <section aria-label="Fotografias e prévia em tempo real" className="min-w-0 overflow-hidden rounded-panel border border-border bg-surface shadow-raised">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3 sm:px-4">
          <h3 className="sr-only text-label font-bold sm:not-sr-only sm:text-h5">Prévia da publicação</h3>
          {layoutPicker}
          {!desktop && <Button ref={propertyTrigger} variant="outline" size="sm" className="gap-1 px-2 text-caption sm:text-label" disabled={disabled} onClick={(event) => showProperties('details', event.currentTarget)}><SlidersHorizontal aria-hidden="true" /> Detalhes</Button>}
        </div>
        <div className="portfolio-editor-canvas p-2.5 sm:p-4">
          <PortfolioPublication fields={fields} serviceName={serviceName} compact className={cn('portfolio-editor-publication mx-auto shadow-raised', fields.layout === 'comparison' && 'portfolio-editor-comparison')}
            media={photoStage} />
          {unusedPhotos && <p className="mt-2 text-center text-caption text-muted-foreground">Ao salvar, somente as fotos do formato escolhido serão mantidas.</p>}
        </div>
      </section>
      {desktop && <aside aria-label="Propriedades do trabalho" className="min-w-0 rounded-panel border border-border bg-surface p-4 shadow-raised sm:p-5">
        <div className="mb-4 flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="size-5 text-interactive" /><h3 className="text-h5">Propriedades</h3></div>
        {properties}
      </aside>}
    </div>
    <div className="rounded-panel border border-border bg-surface p-2 shadow-raised sm:p-3">
      {failure && <p role="alert" className="mb-2 px-1 text-body-sm text-destructive-text">{failure}</p>}
      <div className="grid grid-cols-[44px_minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-2 sm:flex sm:flex-wrap">
        <span role="status" className="col-span-3 min-w-0 flex-1 text-caption text-muted-foreground">{saving ? 'Salvando…' : dirty ? 'Alterações pendentes' : 'Sem alterações'}</span>
        <Link to={base} aria-label="Cancelar" title="Cancelar" aria-disabled={disabled} onClick={(event) => { if (pending.current || imageBusy) event.preventDefault() }}
          className={buttonVariants({ variant: 'ghost', className: 'justify-self-end max-sm:size-11 max-sm:px-0' })}><X aria-hidden="true" className="sm:hidden" /><span className="max-sm:sr-only">Cancelar</span></Link>
        <Button variant="outline" className="max-sm:gap-1 max-sm:px-1 max-sm:text-caption" disabled={disabled} loading={saving === 'DRAFT'}
          onClick={saveDraft}>Salvar rascunho</Button>
        <Button className="max-sm:gap-1 max-sm:px-1 max-sm:text-caption" disabled={disabled} loading={saving === 'PUBLISHED'} onClick={() => void persist('PUBLISHED')}>
          <Globe aria-hidden="true" /> {status === 'PUBLISHED' ? 'Salvar publicação' : 'Publicar'}</Button>
      </div>
    </div>
    </>}
    {!desktop && !mobile && <Sheet open={propertiesOpen} onOpenChange={setPropertiesOpen}>
      <SheetContent side="bottom" className="max-h-[min(85dvh,calc(100dvh-1rem))] sm:mx-auto sm:max-w-xl" onOpenAutoFocus={(event) => {
        if (propertyFocus.current) { event.preventDefault(); focusField(propertyFocus.current); propertyFocus.current = null }
      }} onCloseAutoFocus={(event) => {
        event.preventDefault()
        const target = propertyOrigin.current?.isConnected ? propertyOrigin.current : propertyTrigger.current
        target?.focus()
      }}>
        <SheetTitle>Propriedades</SheetTitle>
        <SheetDescription className="mb-4">Edite as informações e os textos das fotografias.</SheetDescription>
        {properties}
        <Button variant="outline" className="mt-4 w-full" onClick={() => setPropertiesOpen(false)}>Ver prévia</Button>
      </SheetContent>
    </Sheet>}
    <AlertDialog open={removeSlot !== null} onOpenChange={(open) => { if (!open) setRemoveSlot(null) }}>
      <AlertDialogContent onCloseAutoFocus={(event) => { event.preventDefault(); restorePhotoFocus() }}>
        <AlertDialogTitle>Remover fotografia?</AlertDialogTitle>
        <AlertDialogDescription>A foto deixará a prévia. Salve o trabalho para confirmar a alteração.</AlertDialogDescription>
        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><Button variant="destructive" onClick={() => {
          if (removeSlot) changePhoto(removeSlot, null)
          setRemoveSlot(null)
        }}>Remover foto</Button></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {lightbox && <Suspense fallback={<div className="fixed inset-0 z-80 grid place-items-center bg-overlay"><LoadingState title="Abrindo galeria…" /></div>}>
      <PortfolioLightbox slides={lightbox.slides} index={lightbox.index} onClose={() => { setLightbox(null); restorePhotoFocus() }} />
    </Suspense>}
    <AlertDialog open={confirmDraft} onOpenChange={setConfirmDraft}>
      <AlertDialogContent>
        <AlertDialogTitle>Voltar para rascunho?</AlertDialogTitle>
        <AlertDialogDescription>O trabalho sairá da vitrine e poderá ser publicado novamente.</AlertDialogDescription>
        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><Button onClick={() => { setConfirmDraft(false); void persist('DRAFT') }}>Salvar rascunho</Button></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <Sheet open={panel !== null} onOpenChange={(open) => { if (!open && !imageBusy) setPanel(null) }}>
      <SheetContent className="sm:max-w-xl" onEscapeKeyDown={(event) => { if (imageBusy) event.preventDefault() }} onCloseAutoFocus={(event) => {
        event.preventDefault()
        restorePhotoFocus()
      }}>
        <SheetTitle>{panel?.recrop ? 'Recortar fotografia' : panelImage ? 'Editar fotografia' : 'Adicionar fotografia'}{panel ? ' · ' + photoSlots[panel.slot].label : ''}</SheetTitle>
        <SheetDescription className="mb-4">{panel?.recrop ? 'Ajuste o enquadramento da fotografia e salve o recorte.' : 'Selecione uma imagem, recorte e descreva o que aparece nela.'}</SheetDescription>
        {panel?.recrop && !cropFile ? <LoadingState title="Preparando recorte…" /> : panel?.recrop && cropFile === 'error' ?
          <ErrorState title="Não foi possível abrir a fotografia" description="Confira a conexão ou selecione novamente o arquivo."
            action={<div className="flex flex-wrap justify-center gap-2"><Button variant="outline" onClick={() => { setCropFile(null); setCropAttempt((value) => value + 1) }}>Tentar novamente</Button><Button onClick={() => setPanel({ slot: panel.slot })}>Selecionar arquivo</Button></div>} /> :
          panel && <Suspense fallback={<LoadingState title="Preparando envio de imagens…" />}>
          <ImageUploader key={panel.slot} value={panelImage ? { ...panelImage, fileId: panelImage.id } : null} initialFile={panel.recrop && cropFile instanceof File ? cropFile : panel.initialFile}
            compact saveLabel={panel.recrop ? 'Salvar recorte' : undefined}
            aspect={4 / 3} onBusyChange={setImageBusy}
            onRemove={async () => changePhoto(panel.slot, null)}
            onUpload={async (file, alt, progress) => {
              if (state.kind !== 'authorized') throw new Error('Entre novamente com sua conta administrativa.')
              const form = new FormData()
              form.set('file', file)
              form.set('alt', alt)
              const result = await sendImage('/api/images?folder=portfolio&target=portfolio', await adminToken(state.identity.uid), form, progress)
              if (!result) throw new Error('Não foi possível confirmar o envio da imagem.')
              const { fileId, ...metadata } = result
              changePhoto(panel.slot, { ...metadata, id: fileId })
              setPanel(null)
            }} />
        </Suspense>}
        <div className="mt-4 flex items-start gap-2 rounded-control bg-muted p-3 text-caption text-muted-foreground">
          <ShieldCheck aria-hidden="true" className="size-4 shrink-0" /> Utilize somente fotografias autorizadas para divulgação.
        </div>
      </SheetContent>
    </Sheet>
  </section>
}

function ExistingWork({ id, publishIntent }: { id: string; publishIntent: boolean }) {
  const [work, setWork] = useState<PortfolioWork | 'missing' | 'error' | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    void getPortfolioWork(id).then((value) => { if (active) setWork(value ?? 'missing') }, () => { if (active) setWork('error') })
    return () => { active = false }
  }, [id, attempt])
  if (!work) return <LoadingState title="Abrindo trabalho…" />
  if (work === 'missing') return <ErrorState title="Trabalho não encontrado" action={<Link to={base} className={buttonVariants({ variant: 'outline' })}>Voltar ao portfólio</Link>} />
  if (work === 'error') return <ErrorState title="Não foi possível abrir o trabalho" action={<Button variant="outline" onClick={() => { setWork(null); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />
  return <PortfolioEditor work={work} publishIntent={publishIntent} />
}

export function PortfolioEditorPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  return id ? <ExistingWork key={id} id={id} publishIntent={params.has('publicar')} /> : <PortfolioEditor key="new" publishIntent={false} />
}
