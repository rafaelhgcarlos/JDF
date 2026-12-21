import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChevronRight, Globe, Image, Images, ShieldCheck } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { listServices } from '@/modules/services/service-store'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/shared/ui/sheet'
import { cn } from '@/shared/lib/utils'
import type { ContentStatus } from '@/types/firebase'
import { PortfolioPublication } from './PortfolioMedia'
import { PortfolioPhotoControl } from './PortfolioPhotoControl'
import { PortfolioProperties } from './PortfolioProperties'
import type { PortfolioPropertyTab, RelatedServices } from './PortfolioProperties'
import { PortfolioStatus } from './PortfolioStatus'
import { photoSlots, portfolioFields, portfolioStatus, replacePortfolioPhoto, slotsForLayout, validatePortfolio } from './portfolio-model'
import type { PortfolioErrors, PortfolioFields, PortfolioLayout, PortfolioSlot, PortfolioWork } from './portfolio-model'
import { getPortfolioWork, PortfolioSaveError, savePortfolioWork } from './portfolio-store'

const base = '/admin/portfolio'
const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))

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
  const [panel, setPanel] = useState<{ slot: PortfolioSlot; initialFile?: File } | null>(null)
  const [imageBusy, setImageBusy] = useState(false)
  const [saving, setSaving] = useState<ContentStatus | null>(null)
  const [confirmDraft, setConfirmDraft] = useState(false)
  const pending = useRef(false)
  const returnFocus = useRef<HTMLElement | null>(null)
  const dirty = JSON.stringify(fields) !== JSON.stringify(baseline)
  const disabled = saving !== null || imageBusy
  const status = work ? portfolioStatus(work) : 'DRAFT'
  const serviceName = Array.isArray(services) ? services.find(({ id }) => id === fields.serviceId)?.name : undefined
  const panelImage = panel ? fields[panel.slot] : null

  useUnsavedChanges(dirty || imageBusy)
  useEffect(() => {
    let active = true
    void listServices().then((data) => {
      if (active) setServices(data.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')))
    }, () => { if (active) setServices('error') })
    return () => { active = false }
  }, [attempt])

  function change<K extends keyof PortfolioFields>(field: K, value: PortfolioFields[K]) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFailure('')
  }

  function changeLayout(layout: PortfolioLayout) {
    if (layout === fields.layout) return
    setFields((current) => ({ ...current, layout, authorized: false }))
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

  function openPhoto(slot: PortfolioSlot, trigger: HTMLElement, initialFile?: File) {
    returnFocus.current = trigger
    setPanel({ slot, initialFile })
  }

  function focusError(field: keyof PortfolioFields) {
    const slots = slotsForLayout(fields.layout)
    let id = 'portfolio-' + field
    if (slots.includes(field as PortfolioSlot)) {
      const slot = field as PortfolioSlot
      if (fields[slot]) {
        setTab('captions')
        id += '-alt'
      } else id = 'portfolio-photo-' + slot
    } else if (field.endsWith('Caption')) setTab('captions')
    else setTab('details')
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.focus()))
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
  return <section aria-labelledby="portfolio-editor-title" className="space-y-4">
    <div className="space-y-1">
      <nav aria-label="Localização no painel" className="flex min-h-9 min-w-0 items-center gap-2 text-caption text-muted-foreground">
        <Link to={base} className="inline-flex min-h-9 shrink-0 items-center rounded-control px-1 font-semibold hover:underline">Portfólio</Link>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
        <span aria-current="page" className="truncate">{work?.title ?? 'Novo trabalho'}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="portfolio-editor-title" className="text-h2">{work ? 'Editar trabalho' : 'Novo trabalho'}</h2>
        <PortfolioStatus status={status} />
      </div>
    </div>
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,370px)]">
      <section aria-label="Fotografias e prévia em tempo real" className="min-w-0 overflow-hidden rounded-panel border border-border bg-surface shadow-raised">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3 sm:px-5">
          <div><h3 className="text-h5">Fotografias</h3><p className="text-caption text-muted-foreground">Escolha o formato de publicação.</p></div>
          <div role="group" aria-label="Formato das fotografias" className="inline-flex rounded-control border border-border bg-muted p-1">
            {([{ value: 'single', label: 'Foto única', icon: Image }, { value: 'comparison', label: 'Antes e depois', icon: Images }] as const).map(({ value, label, icon: Icon }) =>
              <Button key={value} variant="ghost" size="sm" disabled={disabled} aria-pressed={fields.layout === value}
                className={cn('gap-1.5 px-2 text-caption sm:px-3 sm:text-label', fields.layout === value && 'bg-surface text-interactive shadow-raised')}
                onClick={() => changeLayout(value)}><Icon aria-hidden="true" /> {label}</Button>)}
          </div>
        </div>
        <div className={cn('grid gap-2 border-b border-border p-3 sm:gap-3 sm:px-5', fields.layout === 'comparison' && 'grid-cols-2')}>
          {slotsForLayout(fields.layout).map((slot) => <PortfolioPhotoControl key={slot} slot={slot} image={fields[slot]}
            disabled={disabled} error={errors[slot]} onOpen={openPhoto} />)}
          {unusedPhotos && <p className="col-span-full text-caption text-muted-foreground">Ao salvar, somente as fotos do formato escolhido serão mantidas.</p>}
        </div>
        <div className="bg-muted/45 p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-label font-semibold">Prévia da publicação</h3>
            <span className="text-caption text-muted-foreground">Atualizada em tempo real</span>
          </div>
          <PortfolioPublication fields={fields} serviceName={serviceName} />
          {fields.layout === 'comparison' && fields.beforeImage && fields.afterImage && <p className="mt-2 text-caption text-muted-foreground">Deslize o divisor para comparar as fotografias.</p>}
        </div>
      </section>
      <PortfolioProperties fields={fields} errors={errors} services={services} onChange={change}
        onRetryServices={() => { setServices(null); setAttempt((value) => value + 1) }}
        onAltChange={changeAlt} tab={tab} onTabChange={setTab} disabled={disabled} />
    </div>
    <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 rounded-panel border border-border bg-surface p-2 shadow-raised sm:p-3 lg:bottom-4">
      {failure && <p role="alert" className="mb-2 px-1 text-body-sm text-destructive-text">{failure}</p>}
      <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        <span role="status" className="min-w-0 flex-1 text-caption text-muted-foreground">{saving ? 'Salvando…' : dirty ? 'Alterações pendentes' : 'Sem alterações'}</span>
        <Link to={base} aria-disabled={disabled} onClick={(event) => { if (pending.current || imageBusy) event.preventDefault() }}
          className={buttonVariants({ variant: 'ghost', className: 'justify-self-end' })}>Cancelar</Link>
        <Button variant="outline" className="max-sm:px-2 max-sm:text-caption" disabled={disabled} loading={saving === 'DRAFT'}
          onClick={() => { if (status === 'PUBLISHED') setConfirmDraft(true); else void persist('DRAFT') }}>Salvar rascunho</Button>
        <Button className="max-sm:px-2 max-sm:text-caption" disabled={disabled} loading={saving === 'PUBLISHED'} onClick={() => void persist('PUBLISHED')}>
          <Globe aria-hidden="true" /> {status === 'PUBLISHED' ? 'Salvar publicação' : 'Publicar'}</Button>
      </div>
    </div>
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
        returnFocus.current?.focus()
      }}>
        <SheetTitle>{panelImage ? 'Editar fotografia' : 'Adicionar fotografia'}{panel ? ' · ' + photoSlots[panel.slot].label : ''}</SheetTitle>
        <SheetDescription className="mb-4">Selecione uma imagem, recorte e descreva o que aparece nela.</SheetDescription>
        {panel && <Suspense fallback={<LoadingState title="Preparando envio de imagens…" />}>
          <ImageUploader key={panel.slot} value={panelImage ? { ...panelImage, fileId: panelImage.id } : null} initialFile={panel.initialFile}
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
