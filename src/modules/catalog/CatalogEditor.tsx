import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { useConfirmAdminLeave, useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { maxAltLength } from '@/shared/images/image'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/shared/ui/sheet'
import { Skeleton } from '@/shared/ui/skeleton'
import { Switch } from '@/shared/ui/switch'
import { fieldsOf, labels, slugify, validate } from './classification-model'
import type { Item } from './classification-model'
import { CatalogError, saveItem } from './classification-store'
import type { Catalog } from './classification-store'

const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))

type Props = {
  catalog: Catalog
  item?: Item
  onClose: () => void
  onSaved: () => void
  restoreFocus: () => void
}

export function CatalogEditor({ catalog, item, onClose, onSaved, restoreFocus }: Props) {
  const { state } = useAdminAuth()
  const confirmLeave = useConfirmAdminLeave()
  const { kind, items } = catalog
  const { singular, image } = labels[kind]
  const logo = kind === 'brands'
  const [fields, setFields] = useState(() => fieldsOf(item))
  const [manual, setManual] = useState(Boolean(item))
  const [touched, setTouched] = useState(false)
  const [upload, setUpload] = useState(false)
  const [draft, setDraft] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const [height, setHeight] = useState<number>()
  const pending = useRef(false)
  const nameInput = useRef<HTMLInputElement>(null)
  const slugInput = useRef<HTMLInputElement>(null)
  const errors = validate(fields, items, item?.id)
  const dirty = JSON.stringify(fields) !== JSON.stringify(fieldsOf(item)) || draft
  const busy = saving || imageBusy
  useUnsavedChanges(dirty || busy)

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const resize = () => setHeight(viewport.height)
    viewport.addEventListener('resize', resize)
    return () => viewport.removeEventListener('resize', resize)
  }, [])

  function close() {
    if (!busy) confirmLeave(onClose)
  }

  async function save() {
    if (pending.current || busy || draft) return
    setTouched(true)
    setFailure('')
    if (errors.name || errors.slug) {
      (errors.name ? nameInput : slugInput).current?.focus()
      return
    }
    pending.current = true
    setSaving(true)
    try {
      await saveItem(catalog, fields, item)
      onSaved()
    } catch (error) {
      setFailure(error instanceof CatalogError ? error.message : 'Não foi possível salvar. Confira a conexão e tente novamente.')
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return <Sheet open onOpenChange={open => { if (!open) close() }}>
    <SheetContent className="catalog-editor flex h-dvh flex-col overflow-hidden border-0 !p-0 sm:max-w-none lg:max-w-[32rem] lg:border-s"
      style={{ height }} onOpenAutoFocus={event => {
        event.preventDefault()
        if (window.matchMedia?.('(min-width: 64rem)').matches) nameInput.current?.focus()
        else document.getElementById('catalog-editor-title')?.focus()
      }}
      onCloseAutoFocus={event => { event.preventDefault(); restoreFocus() }}>
      <header className="shrink-0 border-b border-border bg-header-surface px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
        <SheetTitle id="catalog-editor-title" tabIndex={-1} className="w-fit text-h4">{item ? 'Editar' : 'Nova'} {singular}</SheetTitle>
        <SheetDescription className="sr-only">Preencha os dados e salve as alterações.</SheetDescription>
      </header>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={event => { event.preventDefault(); void save() }} noValidate>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          <div className="grid min-w-0 gap-5">
            <Input required ref={nameInput} label="Nome" placeholder={logo ? 'Nome da marca' : 'Nome da categoria'}
              maxLength={120} autoComplete="off" value={fields.name} disabled={busy}
              error={touched || fields.name ? errors.name : undefined}
              onChange={event => {
                setTouched(true)
                const name = event.target.value
                setFields({ ...fields, name, slug: manual ? fields.slug : slugify(name) })
              }} />
            <Input required ref={slugInput} label="Slug" autoComplete="off" spellCheck={false} maxLength={120}
              value={fields.slug} disabled={busy} hint="Identificador usado no endereço da página."
              error={touched || manual || fields.name ? errors.slug : undefined}
              onChange={event => { setManual(true); setFields({ ...fields, slug: event.target.value }) }} />
            <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 border-y border-border py-3">
              <span className="grid gap-1">
                <span className="text-label font-semibold">Visibilidade</span>
                <span className="text-body-sm text-muted-foreground">{fields.visible ? 'Visível quando o catálogo estiver ativo.' : 'Oculta na loja. Os vínculos são mantidos.'}</span>
              </span>
              <Switch aria-label="Visível na loja" checked={fields.visible} disabled={busy}
                onCheckedChange={visible => setFields({ ...fields, visible })} />
            </label>
            <section aria-label={image} className="grid min-w-0 gap-3">
              <h3 className="text-label font-semibold">{image}</h3>
              {upload ? <Suspense fallback={<Skeleton className="h-36 w-full" />}>
                <ImageUploader compact preserveAspect={logo} aspect={1}
                  value={fields.image ? { ...fields.image, fileId: fields.image.id } : null}
                  onDraftChange={setDraft} onBusyChange={setImageBusy}
                  saveLabel={logo ? 'Usar logotipo' : 'Usar imagem'}
                  onUpload={async (file, alt, progress) => {
                    if (state.kind !== 'authorized') throw new Error('Entre novamente no painel.')
                    const form = new FormData()
                    form.set('file', file)
                    form.set('alt', alt)
                    const path = logo ? 'marcas&target=brand' : 'categorias&target=category'
                    const result = await sendImage('/api/images?folder=' + path, await adminToken(state.identity.uid), form, progress)
                    if (!result) throw new Error('Não foi possível concluir o envio.')
                    const { fileId, ...metadata } = result
                    setFields(previous => ({ ...previous, image: { ...metadata, id: fileId } }))
                    setUpload(false)
                  }} />
                <Button variant="ghost" disabled={imageBusy} onClick={() => { setDraft(false); setUpload(false) }}>Voltar aos dados</Button>
              </Suspense> : <>
                {fields.image && <img className={logo ? 'catalog-logo h-32 w-full rounded-control object-contain p-4' : 'h-36 w-full rounded-control object-cover'}
                  src={fields.image.url} alt={fields.image.alt} />}
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" disabled={busy} onClick={() => setUpload(true)}>
                    <ImagePlus aria-hidden="true" />{fields.image ? 'Substituir' : 'Adicionar ' + image.toLowerCase()}
                  </Button>
                  {fields.image && <Button variant="ghost" disabled={busy} onClick={() => setFields({ ...fields, image: null })}>
                    <Trash2 aria-hidden="true" />Remover
                  </Button>}
                </div>
                {fields.image && <Input label="Texto alternativo" maxLength={maxAltLength} disabled={busy}
                  hint="Descreva a imagem para quem usa leitor de tela." value={fields.image.alt}
                  onChange={event => setFields({ ...fields, image: { ...fields.image!, alt: event.target.value } })} />}
              </>}
            </section>
          </div>
        </div>
        <footer className="shrink-0 border-t border-border bg-header-surface px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {failure && <p role="alert" className="mb-3 text-body-sm text-destructive-text">{failure}</p>}
          {draft && <p role="status" className="mb-2 text-body-sm text-muted-foreground">Conclua ou cancele a seleção da imagem.</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={close}>Cancelar</Button>
            <Button type="submit" loading={saving} disabled={imageBusy || draft || !dirty}>{saving ? 'Salvando…' : 'Salvar'}</Button>
          </div>
        </footer>
      </form>
    </SheetContent>
  </Sheet>
}
