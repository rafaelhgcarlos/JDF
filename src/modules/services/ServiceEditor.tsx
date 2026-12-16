import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, Eye, Globe, RotateCcw, Star } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from '@/shared/ui/alert-dialog'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Input } from '@/shared/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { Skeleton } from '@/shared/ui/skeleton'
import { Switch } from '@/shared/ui/switch'
import { Textarea } from '@/shared/ui/textarea'
import type { ContentStatus } from '@/types/firebase'
import { ServiceGallery } from './ServiceGallery'
import { getService, saveService, ServiceSaveError, serviceFields, serviceLimits, serviceSlug } from './service-store'
import type { Service, ServiceFields } from './service-store'

const base = '/admin/servicos'
const publishMessages = { ARCHIVED: 'Serviço arquivado', DRAFT: 'Rascunho salvo', PUBLISHED: 'Serviço publicado' }
const ServiceDescription = lazy(() => import('./ServiceDescription').then(({ ServiceDescription }) => ({ default: ServiceDescription })))
const ServiceDescriptionPreview = lazy(() => import('./ServiceDescription').then(({ ServiceDescriptionPreview }) => ({ default: ServiceDescriptionPreview })))

function ServicePreview({ fields, initialOpen, disabled }: { fields: ServiceFields; initialOpen: boolean; disabled: boolean }) {
  const [open, setOpen] = useState(initialOpen)
  const cover = fields.images[0]
  return <Sheet open={open} onOpenChange={setOpen}>
    <SheetTrigger asChild>
      <Button variant="outline" disabled={disabled}><Eye aria-hidden="true" /> Prévia</Button>
    </SheetTrigger>
    <SheetContent className="overflow-y-auto sm:max-w-2xl">
      <SheetTitle>Prévia do serviço</SheetTitle>
      <SheetDescription>Veja como o conteúdo aparece na vitrine.</SheetDescription>
      <article className="mt-5 overflow-hidden rounded-panel border border-border bg-background">
        {cover && <img className="aspect-[16/9] w-full object-cover" src={cover.url} alt={cover.alt} />}
        <div className="space-y-4 p-5 sm:p-7">
          {fields.featured && <Badge variant="warning"><Star aria-hidden="true" /> Em destaque</Badge>}
          <h3 className="text-h2 wrap-break-word">{fields.name.trim() || 'Nome do serviço'}</h3>
          {fields.summary && <p className="text-body text-muted-foreground wrap-break-word">{fields.summary}</p>}
          {fields.description && <Suspense fallback={<Skeleton className="h-20" />}><ServiceDescriptionPreview value={fields.description} /></Suspense>}
          {fields.images.length > 1 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {fields.images.slice(1).map((image) => <img key={image.id} className="aspect-[4/3] w-full rounded-control object-cover" src={image.url} alt={image.alt} />)}
          </div>}
        </div>
      </article>
    </SheetContent>
  </Sheet>
}

function Editor({ service, preview }: { service?: Service; preview: boolean }) {
  const navigate = useNavigate()
  const [fields, setFields] = useState(() => serviceFields(service))
  const [baseline, setBaseline] = useState(fields)
  const [manualSlug, setManualSlug] = useState(Boolean(service))
  const [error, setError] = useState('')
  const [invalid, setInvalid] = useState<'name' | 'slug' | null>(null)
  const [reverting, setReverting] = useState(false)
  const [saving, setSaving] = useState<ContentStatus | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const pending = useRef(false)
  const dirty = JSON.stringify(fields) !== JSON.stringify(baseline)
  const archived = service?.status === 'ARCHIVED'
  const published = service?.status === 'PUBLISHED' && service.active
  const status = service?.status === 'PUBLISHED' ? 'Publicado' : archived ? 'Arquivado' : 'Rascunho'

  function change<K extends keyof ServiceFields>(key: K, value: ServiceFields[K]) {
    setFields((current) => ({ ...current, [key]: value }))
    if (key === invalid) setInvalid(null)
  }

  async function persist(next: ContentStatus) {
    if (pending.current) throw new Error('Salvamento em andamento.')
    const field = !fields.name.trim() ? 'name' : !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fields.slug) ? 'slug' : null
    if (field) {
      setInvalid(field)
      form.current?.querySelector<HTMLInputElement>('input[name="' + field + '"]')?.focus()
      throw new Error('Revise os campos destacados.')
    }
    pending.current = true
    setSaving(next)
    setError('')
    try {
      await saveService(fields, next, service)
      flushSync(() => setBaseline(fields))
      toast.success(archived && next === 'DRAFT' ? 'Serviço restaurado como rascunho' : publishMessages[next])
    } catch (failure) {
      setError(failure instanceof ServiceSaveError ? failure.message : 'Não foi possível salvar. Suas alterações continuam no editor.')
      throw failure
    } finally {
      pending.current = false
      setSaving(null)
    }
  }

  useUnsavedChanges(dirty)

  async function submit(next: ContentStatus) {
    try {
      await persist(next)
      void navigate(base, { replace: !service })
    } catch {
      // Os campos e a mensagem de erro permanecem disponíveis para outra tentativa.
    }
  }

  return (
    <form ref={form} noValidate onSubmit={(event) => event.preventDefault()} className="space-y-5">
      <div>
        <Link to={base} className={buttonVariants({ variant: 'ghost', className: '-ms-2 mb-1 text-muted-foreground' })}><ArrowLeft aria-hidden="true" /> Serviços</Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-h2">{service ? 'Editar serviço' : 'Novo serviço'}</h2>
          <Badge variant={service?.status === 'PUBLISHED' && service.active ? 'success' : 'neutral'}>
            {service?.status === 'PUBLISHED' && !service.active ? 'Publicação inativa' : status}
          </Badge>
        </div>
      </div>
      <fieldset disabled={saving !== null} className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section aria-labelledby="service-details" className="min-w-0 space-y-4 rounded-panel border border-border bg-surface p-4 sm:p-6">
          <h3 id="service-details" className="text-h4">Informações do serviço</h3>
          <Input label="Nome do serviço" name="name" required value={fields.name} maxLength={serviceLimits.name}
            error={invalid === 'name' ? 'Informe o nome do serviço.' : undefined} placeholder="Ex. Manutenção elétrica"
            onChange={(event) => {
              const name = event.target.value
              setFields((current) => ({ ...current, name, slug: manualSlug ? current.slug : serviceSlug(name) }))
              setInvalid(null)
            }} />
          <Input label="Slug" name="slug" required value={fields.slug} maxLength={serviceLimits.slug}
            autoCapitalize="none" spellCheck={false} placeholder="manutencao-eletrica" hint="Endereço na vitrine. Use letras minúsculas, números e hífens."
            error={invalid === 'slug' ? 'Informe um endereço válido.' : undefined}
            onChange={(event) => { setManualSlug(true); change('slug', event.target.value) }} />
          <Textarea label="Resumo" rows={2} value={fields.summary} maxLength={serviceLimits.summary}
            placeholder="Uma frase para apresentar o serviço na vitrine." onChange={(event) => change('summary', event.target.value)} />
          <Suspense fallback={<div role="status" aria-label="Carregando editor de descrição"><Skeleton className="h-48" /></div>}>
            <ServiceDescription value={fields.description} disabled={saving !== null} onChange={(value) => change('description', value)} />
          </Suspense>
        </section>
        <aside className="min-w-0 self-start rounded-panel border border-border bg-surface p-4 sm:p-6">
          <ServiceGallery images={fields.images} onChange={(value) => change('images', value)} disabled={saving !== null} />
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
            <div>
              <label htmlFor="service-featured" className="text-body-sm font-semibold">Destaque na vitrine</label>
              <p id="service-featured-hint" className="mt-0.5 text-caption text-muted-foreground">Marca o serviço publicado como destaque.</p>
            </div>
            <Switch id="service-featured" aria-describedby="service-featured-hint" checked={fields.featured}
              onCheckedChange={(value) => change('featured', value)} />
          </div>
        </aside>
      </fieldset>
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 space-y-2 rounded-panel border border-border bg-surface p-2.5 shadow-sm sm:p-3 lg:bottom-4">
        {error && <p role="alert" className="px-1 text-body-sm text-destructive-text">{error}</p>}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 sm:flex sm:flex-wrap">
          <span role="status" className="text-caption text-muted-foreground">{saving ? 'Salvando…' : dirty ? 'Alterações não salvas' : 'Sem alterações pendentes'}</span>
          <Link to={base} className={buttonVariants({ variant: 'ghost', className: 'sm:ms-auto' })}
            aria-disabled={saving !== null} onClick={(event) => { if (pending.current) event.preventDefault() }}>Cancelar</Link>
          <ServicePreview fields={fields} initialOpen={preview} disabled={saving !== null} />
          <div className="col-span-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {published ? <AlertDialog open={reverting} onOpenChange={setReverting}>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={saving !== null} loading={saving === 'DRAFT'}>Salvar rascunho</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Voltar para rascunho?</AlertDialogTitle>
                <AlertDialogDescription>O serviço sairá da vitrine até que você publique novamente.</AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogCancel>Manter publicação</AlertDialogCancel>
                  <Button onClick={() => { setReverting(false); void submit('DRAFT') }}>Salvar rascunho</Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog> : <Button variant="outline" disabled={saving !== null} loading={saving === 'DRAFT'} onClick={() => void submit('DRAFT')}>
              {archived && <RotateCcw aria-hidden="true" />}{archived ? 'Restaurar rascunho' : 'Salvar rascunho'}
            </Button>}
            {!archived && <Button disabled={saving !== null} loading={saving === 'PUBLISHED'} onClick={() => void submit('PUBLISHED')}>
              <Globe aria-hidden="true" /> {published ? 'Salvar publicação' : 'Publicar'}
            </Button>}
            {archived && <Button disabled={saving !== null} loading={saving === 'ARCHIVED'} onClick={() => void submit('ARCHIVED')}>Salvar edição</Button>}
          </div>
        </div>
      </div>
    </form>
  )
}

function ExistingService({ id, preview }: { id: string; preview: boolean }) {
  const [result, setResult] = useState<Service | 'missing' | 'error' | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let mounted = true
    void getService(id).then((value) => { if (mounted) setResult(value ?? 'missing') }, () => { if (mounted) setResult('error') })
    return () => { mounted = false }
  }, [id, attempt])

  if (!result) return <LoadingState title="Abrindo serviço…" />
  if (result === 'missing') return <ErrorState title="Serviço não encontrado" action={<Link to={base} className={buttonVariants({ variant: 'outline' })}>Voltar aos serviços</Link>} />
  if (result === 'error') return <ErrorState title="Não foi possível abrir o serviço" action={
    <Button variant="outline" onClick={() => { setResult(null); setAttempt((value) => value + 1) }}>Tentar novamente</Button>
  } />
  return <Editor service={result} preview={preview} />
}

export function ServiceEditorPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  return id ? <ExistingService key={id} id={id} preview={params.has('previa')} /> : <Editor key="new" preview={false} />
}
