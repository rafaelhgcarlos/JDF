import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChevronRight, Globe, Redo2, SlidersHorizontal, Undo2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { readSettings } from '@/modules/company-settings/settings-store'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { Button, IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import type { ContentStatus, PublicSettingsDocument } from '@/types/firebase'
import { BannerStatus } from './BannerStatus'
import { BannerDevicePicker } from './BannerVisual'
import type { BannerDevice } from './BannerVisual'
import { BannerProperties, propertyTabFor } from './BannerProperties'
import type { PropertyTab } from './BannerProperties'
import { bannerFields, bannerState, validateBanner } from './banner-model'
import type { Banner, BannerErrors, BannerFields } from './banner-model'
import { BannerSaveError, getBanner, saveBanner } from './banner-store'
import { useBannerClock } from './use-banner-clock'
import { bannerHistoryReducer, createBannerHistory } from './banner-history'
import { applyBannerTemplate, bannerTemplates } from './banner-templates'
import type { BannerTemplate } from './banner-templates'
import { BannerTemplatePicker } from './BannerTemplatePicker'
import { BannerEditingCanvas } from './BannerEditingCanvas'
import { BannerFullscreenPreview } from './BannerFullscreenPreview'

const base = '/admin/banners'
const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))

function BannerEditor({ banner }: { banner?: Banner }) {
  const { state } = useAdminAuth()
  const navigate = useNavigate()
  const [history, dispatch] = useReducer(bannerHistoryReducer, banner, (initial) => createBannerHistory(bannerFields(initial)))
  const fields = history.current
  const [baseline, setBaseline] = useState(fields)
  const [errors, setErrors] = useState<BannerErrors>({})
  const [failure, setFailure] = useState('')
  const [saving, setSaving] = useState<ContentStatus | null>(null)
  const pending = useRef(false)
  const [confirmDraft, setConfirmDraft] = useState(false)
  const [tab, setTab] = useState<PropertyTab>('content')
  const [device, setDevice] = useState<BannerDevice>(() => window.matchMedia?.('(max-width: 767px)').matches ? 'mobile' : 'desktop')
  const [propertiesOpen, setPropertiesOpen] = useState(false)
  const [imageOpen, setImageOpen] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const [initialFile, setInitialFile] = useState<File>()
  const imageTrigger = useRef<HTMLElement | null>(null)
  const propertyTrigger = useRef<HTMLButtonElement>(null)
  const [settings, setSettings] = useState<PublicSettingsDocument | null | undefined>(undefined)
  const [modelsOpen, setModelsOpen] = useState(!banner)
  const [pendingTemplate, setPendingTemplate] = useState<BannerTemplate | null>(null)
  const [fullscreenOpen, setFullscreenOpen] = useState(false)
  const clockBanners = useMemo(() => banner ? [banner] : [], [banner])
  const now = useBannerClock(clockBanners)
  const dirty = JSON.stringify(fields) !== JSON.stringify(baseline)
  const published = banner?.status === 'PUBLISHED'
  const metadata = fields.image ? { ...fields.image, fileId: fields.image.id } : null
  const disabled = saving !== null || imageBusy
  const catalogEnabled = settings?.catalogEnabled === true
  const templates = useMemo(() => bannerTemplates(catalogEnabled), [catalogEnabled])

  useEffect(() => {
    let active = true
    void readSettings(true).then((value) => { if (active) setSettings(value) }, () => { if (active) setSettings(null) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const desktop = window.matchMedia?.('(min-width: 1280px)')
    if (!desktop) return
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setPropertiesOpen(false)
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  useUnsavedChanges(dirty || imageBusy)

  function changePatch(patch: Partial<BannerFields>, group?: keyof BannerFields) {
    dispatch({ type: 'change', patch, group })
    setErrors((current) => {
      const next = { ...current }
      for (const field of Object.keys(patch) as (keyof BannerFields)[]) delete next[field]
      return next
    })
    setFailure('')
  }

  function change<K extends keyof BannerFields>(field: K, value: BannerFields[K], grouped = false) {
    changePatch({ [field]: value }, grouped ? field : undefined)
  }

  const editHistory = useCallback((type: 'undo' | 'redo') => {
    dispatch({ type })
    setErrors({})
    setFailure('')
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (disabled || imageOpen || modelsOpen || confirmDraft || pendingTemplate || fullscreenOpen
        || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return
      if (event.target instanceof HTMLElement && event.target.closest('[role="alertdialog"]')) return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      event.preventDefault()
      editHistory(key === 'y' || event.shiftKey ? 'redo' : 'undo')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirmDraft, disabled, editHistory, fullscreenOpen, imageOpen, modelsOpen, pendingTemplate])

  function selectTemplate(template: BannerTemplate) {
    const next = applyBannerTemplate(fields, template)
    if (JSON.stringify(next) !== JSON.stringify(fields) && JSON.stringify(fields) !== JSON.stringify(bannerFields())) {
      setPendingTemplate(template)
      return
    }
    applyTemplate(template)
  }

  function applyTemplate(template: BannerTemplate) {
    changePatch(applyBannerTemplate(fields, template))
    setPendingTemplate(null)
    setModelsOpen(false)
    setTab('content')
  }

  function openImage(trigger: HTMLElement, file?: File) {
    imageTrigger.current = trigger
    setInitialFile(file)
    setImageOpen(true)
  }

  function focusField(field: keyof BannerFields) {
    setTab(propertyTabFor(field))
    if (!window.matchMedia?.('(min-width: 1280px)').matches) setPropertiesOpen(true)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const inputs = document.querySelectorAll<HTMLElement>('[name="banner-' + field + '"]')
      const target = Array.from(inputs).find((input) => input.getClientRects().length > 0)
      if (target) target.focus()
      else if (field === 'destination') {
        const choices = document.querySelectorAll<HTMLElement>('[name="banner-destination-choice"]')
        Array.from(choices).find((input) => input.getClientRects().length > 0)?.focus()
      }
    }))
  }

  async function persist(status: ContentStatus) {
    if (pending.current || imageBusy) return
    const validation = validateBanner(fields)
    setErrors(validation)
    const first = Object.keys(validation)[0] as keyof BannerFields | undefined
    if (first) {
      setFailure('Revise os campos indicados nas propriedades.')
      focusField(first)
      return
    }
    pending.current = true
    setSaving(status)
    setFailure('')
    try {
      await saveBanner(fields, status, banner)
      flushSync(() => setBaseline(fields))
      toast.success(status === 'DRAFT' ? 'Rascunho salvo.' : 'Publicação salva.')
      void navigate(base)
    } catch (error) {
      setFailure(error instanceof BannerSaveError ? error.message : 'Não foi possível salvar. Suas alterações continuam no editor.')
    } finally {
      pending.current = false
      setSaving(null)
    }
  }

  const properties = <BannerProperties fields={fields} errors={errors} tab={tab} onTabChange={setTab}
    onChange={change} onPatch={changePatch} onFinishEdit={() => dispatch({ type: 'finish' })}
    onImage={openImage} disabled={disabled} whatsapp={settings?.whatsapp} settingsLoading={settings === undefined} catalogEnabled={catalogEnabled} />
  const historyControls = <div role="group" aria-label="Histórico de edição" className="flex rounded-control border border-border bg-surface">
    <IconButton label="Desfazer alteração" title="Desfazer (Ctrl+Z)" aria-keyshortcuts="Control+Z Meta+Z" disabled={disabled || !history.past.length}
      onClick={() => editHistory('undo')}><Undo2 aria-hidden="true" /></IconButton>
    <IconButton label="Refazer alteração" title="Refazer (Ctrl+Shift+Z)" aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" disabled={disabled || !history.future.length}
      onClick={() => editHistory('redo')}><Redo2 aria-hidden="true" /></IconButton>
  </div>

  return <section aria-labelledby="banner-editor-title" className="space-y-4">
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1">
      <nav aria-label="Localização no painel" className="flex min-h-9 min-w-0 items-center gap-2 text-caption text-muted-foreground sm:col-span-2">
        <Link to={base} className="inline-flex min-h-9 shrink-0 items-center rounded-control px-1 font-semibold hover:text-interactive hover:underline">Banners</Link>
        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
        <span aria-current="page" className="truncate">{banner?.title ?? 'Novo banner'}</span>
      </nav>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 max-sm:col-span-2 max-sm:row-start-2">
        <h2 id="banner-editor-title" className="text-h2">{banner ? 'Editar banner' : 'Novo banner'}</h2>
        <BannerStatus state={banner ? bannerState(banner, now) : 'draft'} />
      </div>
      <div className="flex flex-wrap items-center gap-2 max-sm:col-start-2 max-sm:row-start-1">
        {historyControls}
        <BannerTemplatePicker open={modelsOpen} onOpenChange={setModelsOpen} templates={templates} disabled={disabled} onSelect={selectTemplate} />
      </div>
    </div>

    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
      <section aria-label="Prévia em tempo real" className="min-w-0 overflow-hidden rounded-panel border border-border bg-surface shadow-raised xl:sticky xl:top-26">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border px-3 py-2 sm:flex sm:flex-wrap sm:justify-between sm:px-4 sm:py-3">
          <div className="min-w-0 max-sm:col-start-1 max-sm:row-start-1">
            <h3 className="text-h5">Prévia da vitrine</h3>
            <p className="hidden text-caption text-muted-foreground sm:block">Atualizada ao editar</p>
          </div>
          <div className="max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-self-end sm:order-last"><BannerFullscreenPreview banner={fields} device={device} onDeviceChange={setDevice} open={fullscreenOpen} onOpenChange={setFullscreenOpen} /></div>
          <Sheet open={propertiesOpen} onOpenChange={setPropertiesOpen}>
            <SheetTrigger asChild><Button ref={propertyTrigger} variant="outline" size="sm" className="gap-1.5 px-2 text-caption max-sm:col-start-2 max-sm:row-start-2 xl:hidden"
              aria-label="Propriedades do banner" disabled={saving !== null}><SlidersHorizontal aria-hidden="true" /> Propriedades</Button></SheetTrigger>
            <SheetContent side="bottom" className="max-h-[min(74dvh,calc(100dvh-1rem))] xl:hidden">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pe-9">
                <SheetTitle className="pe-0">Propriedades</SheetTitle>
                {historyControls}
              </div>
              <SheetDescription className="sr-only">Edite o conteúdo, a aparência e a publicação.</SheetDescription>
              {properties}
              {failure && <p role="alert" className="mt-3 text-body-sm text-destructive-text">{failure}</p>}
              <Button variant="outline" className="mt-5 w-full" onClick={() => setPropertiesOpen(false)}>Ver prévia</Button>
            </SheetContent>
          </Sheet>
          <div className="max-sm:col-start-1 max-sm:row-start-2"><BannerDevicePicker device={device} onChange={setDevice} /></div>
        </div>
        <BannerEditingCanvas banner={fields} device={device} onEditText={focusField} onImage={openImage} disabled={disabled} />
      </section>

      <aside aria-label="Propriedades" className="hidden min-w-0 rounded-panel border border-border bg-surface p-4 shadow-raised xl:block">
        <div className="mb-4 flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="size-5 text-interactive" /><h3 className="text-h5">Propriedades</h3></div>
        {properties}
      </aside>
    </div>

    <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 rounded-panel border border-border bg-surface p-2 shadow-raised sm:p-3 lg:bottom-4">
      {failure && <p role="alert" className="mb-2 px-1 text-body-sm text-destructive-text">{failure}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 sm:flex sm:flex-wrap">
        <span role="status" className="min-w-0 flex-1 text-caption text-muted-foreground">
          {saving ? 'Salvando…' : dirty ? 'Alterações pendentes' : 'Sem alterações'}
        </span>
        <Link to={base} aria-disabled={saving !== null || imageBusy} onClick={(event) => { if (pending.current || imageBusy) event.preventDefault() }}
          className={buttonVariants({ variant: 'ghost', className: 'justify-self-end' })}>Cancelar</Link>
        <Button variant="outline" className="max-sm:gap-1 max-sm:px-2 max-sm:text-caption" disabled={saving !== null || imageBusy} loading={saving === 'DRAFT'}
          onClick={() => { if (published) setConfirmDraft(true); else void persist('DRAFT') }}>Salvar rascunho</Button>
        <Button className="max-sm:gap-1 max-sm:px-2 max-sm:text-caption" disabled={saving !== null || imageBusy} loading={saving === 'PUBLISHED'}
          onClick={() => void persist('PUBLISHED')}><Globe aria-hidden="true" /> {published ? 'Salvar publicação' : 'Publicar'}</Button>
      </div>
    </div>

    <AlertDialog open={confirmDraft} onOpenChange={setConfirmDraft}>
      <AlertDialogContent>
        <AlertDialogTitle>Voltar para rascunho?</AlertDialogTitle>
        <AlertDialogDescription>O banner sairá da vitrine até ser publicado novamente.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button onClick={() => { setConfirmDraft(false); void persist('DRAFT') }}>Salvar rascunho</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog open={pendingTemplate !== null} onOpenChange={(open) => { if (!open) setPendingTemplate(null) }}>
      <AlertDialogContent>
        <AlertDialogTitle>Aplicar modelo {pendingTemplate?.label}?</AlertDialogTitle>
        <AlertDialogDescription>Os textos, o destino e a aparência serão substituídos. A foto e o agendamento atuais serão preservados.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button onClick={() => { if (pendingTemplate) applyTemplate(pendingTemplate) }}>Aplicar modelo</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <Sheet open={imageOpen} onOpenChange={(open) => { if (!open && !imageBusy) { setImageOpen(false); setInitialFile(undefined) } }}>
      <SheetContent className="sm:max-w-xl" onCloseAutoFocus={(event) => {
        event.preventDefault()
        const target = imageTrigger.current?.isConnected ? imageTrigger.current : propertyTrigger.current
        target?.focus()
      }}>
        <SheetTitle>{fields.image ? 'Editar fotografia' : 'Adicionar fotografia'}</SheetTitle>
        <SheetDescription className="mb-4">Recorte a fotografia panorâmica e informe o texto alternativo.</SheetDescription>
        <Suspense fallback={<LoadingState title="Preparando envio de imagens…" />}>
          <ImageUploader value={metadata} initialFile={initialFile} aspect={5 / 2} onBusyChange={setImageBusy}
            onRemove={async () => change('image', null)}
            onUpload={async (file, alt, progress) => {
              if (state.kind !== 'authorized') throw new Error('Entre novamente com sua conta administrativa.')
              const form = new FormData()
              form.set('file', file)
              form.set('alt', alt)
              const result = await sendImage('/api/images?folder=banners&target=banner', await adminToken(state.identity.uid), form, progress)
              if (!result) throw new Error('Não foi possível confirmar o envio da imagem.')
              const { fileId, ...image } = result
              change('image', { ...image, id: fileId })
              setImageOpen(false)
              setInitialFile(undefined)
            }} />
        </Suspense>
      </SheetContent>
    </Sheet>
  </section>
}

function ExistingBanner({ id }: { id: string }) {
  const [result, setResult] = useState<Banner | 'missing' | 'error' | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let mounted = true
    void getBanner(id).then((banner) => { if (mounted) setResult(banner ?? 'missing') }, () => { if (mounted) setResult('error') })
    return () => { mounted = false }
  }, [id, attempt])
  if (!result) return <LoadingState title="Abrindo banner…" />
  if (result === 'missing') return <ErrorState title="Banner não encontrado" action={<Link to={base} className={buttonVariants({ variant: 'outline' })}>Voltar aos banners</Link>} />
  if (result === 'error') return <ErrorState title="Não foi possível abrir o banner" action={<Button variant="outline" onClick={() => { setResult(null); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />
  return <BannerEditor banner={result} />
}

export function BannerEditorPage() {
  const { id } = useParams()
  return id ? <ExistingBanner key={id} id={id} /> : <BannerEditor key="new" />
}
