import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChevronRight, Globe, SlidersHorizontal } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import type { ContentStatus } from '@/types/firebase'
import { BannerStatus } from './BannerStatus'
import { BannerDevicePicker, BannerPreviewCanvas } from './BannerVisual'
import type { BannerDevice } from './BannerVisual'
import { BannerProperties, propertyTabFor } from './BannerProperties'
import type { PropertyTab } from './BannerProperties'
import { bannerFields, bannerState, validateBanner } from './banner-model'
import type { Banner, BannerErrors, BannerFields } from './banner-model'
import { BannerSaveError, getBanner, saveBanner } from './banner-store'
import { useBannerClock } from './use-banner-clock'

const base = '/admin/banners'
const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))

function BannerEditor({ banner }: { banner?: Banner }) {
  const { state } = useAdminAuth()
  const navigate = useNavigate()
  const [fields, setFields] = useState(() => bannerFields(banner))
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
  const imageTrigger = useRef<HTMLButtonElement | null>(null)
  const propertyTrigger = useRef<HTMLButtonElement>(null)
  const clockBanners = useMemo(() => banner ? [banner] : [], [banner])
  const now = useBannerClock(clockBanners)
  const dirty = JSON.stringify(fields) !== JSON.stringify(baseline)
  const published = banner?.status === 'PUBLISHED'
  const metadata = fields.image ? { ...fields.image, fileId: fields.image.id } : null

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

  function change<K extends keyof BannerFields>(field: K, value: BannerFields[K]) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFailure('')
  }

  function openImage(trigger: HTMLButtonElement) {
    imageTrigger.current = trigger
    setImageOpen(true)
  }

  function focusInvalid(field: keyof BannerFields) {
    setTab(propertyTabFor(field))
    if (!window.matchMedia?.('(min-width: 1280px)').matches) setPropertiesOpen(true)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const inputs = document.querySelectorAll<HTMLElement>('[name="banner-' + field + '"]')
      Array.from(inputs).find((input) => input.getClientRects().length > 0)?.focus()
    }))
  }

  async function persist(status: ContentStatus) {
    if (pending.current || imageBusy) return
    const validation = validateBanner(fields)
    setErrors(validation)
    const first = Object.keys(validation)[0] as keyof BannerFields | undefined
    if (first) {
      setFailure('Revise os campos indicados nas propriedades.')
      focusInvalid(first)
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
    onChange={change} onImage={openImage} disabled={saving !== null || imageBusy} />

  return <section aria-labelledby="banner-editor-title" className="space-y-4">
    <div className="space-y-1">
      <nav aria-label="Localização no painel" className="flex min-h-9 min-w-0 items-center gap-2 text-caption text-muted-foreground">
        <Link to={base} className="inline-flex min-h-9 shrink-0 items-center rounded-control px-1 font-semibold hover:text-interactive hover:underline">Banners</Link>
        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
        <span aria-current="page" className="truncate">{banner?.title ?? 'Novo banner'}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="banner-editor-title" className="text-h2">{banner ? 'Editar banner' : 'Novo banner'}</h2>
        <BannerStatus state={banner ? bannerState(banner, now) : 'draft'} />
      </div>
    </div>

    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
      <section aria-label="Prévia em tempo real" className="min-w-0 overflow-hidden rounded-panel border border-border bg-surface shadow-raised xl:sticky xl:top-26">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3 sm:px-4">
          <div className="max-sm:w-full">
            <h3 className="text-h5">Prévia da vitrine</h3>
            <p className="hidden text-caption text-muted-foreground sm:block">Atualizada ao editar</p>
          </div>
          <Sheet open={propertiesOpen} onOpenChange={setPropertiesOpen}>
            <SheetTrigger asChild><Button ref={propertyTrigger} variant="outline" size="sm" className="gap-1.5 px-2 text-caption max-sm:order-last xl:hidden"
              aria-label="Propriedades do banner" disabled={saving !== null}><SlidersHorizontal aria-hidden="true" /> Propriedades</Button></SheetTrigger>
            <SheetContent side="bottom" className="max-h-[min(74dvh,calc(100dvh-1rem))] xl:hidden">
              <SheetTitle>Propriedades</SheetTitle>
              <SheetDescription className="mb-4">Edite o conteúdo, a aparência e a publicação.</SheetDescription>
              {properties}
              {failure && <p role="alert" className="mt-3 text-body-sm text-destructive-text">{failure}</p>}
              <Button variant="outline" className="mt-5 w-full" onClick={() => setPropertiesOpen(false)}>Ver prévia</Button>
            </SheetContent>
          </Sheet>
          <BannerDevicePicker device={device} onChange={setDevice} />
        </div>
        <BannerPreviewCanvas banner={fields} device={device} />
        <div className="border-t border-border px-3 py-2 text-caption text-muted-foreground sm:px-4">A fotografia se adapta ao formato de cada tela.</div>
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

    <Sheet open={imageOpen} onOpenChange={(open) => { if (!open && !imageBusy) setImageOpen(false) }}>
      <SheetContent className="sm:max-w-xl" onCloseAutoFocus={(event) => {
        event.preventDefault()
        const target = imageTrigger.current?.isConnected ? imageTrigger.current : propertyTrigger.current
        target?.focus()
      }}>
        <SheetTitle>{fields.image ? 'Editar fotografia' : 'Adicionar fotografia'}</SheetTitle>
        <SheetDescription className="mb-4">Recorte a fotografia panorâmica e informe o texto alternativo.</SheetDescription>
        <Suspense fallback={<LoadingState title="Preparando envio de imagens…" />}>
          <ImageUploader value={metadata} aspect={5 / 2} onBusyChange={setImageBusy}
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
