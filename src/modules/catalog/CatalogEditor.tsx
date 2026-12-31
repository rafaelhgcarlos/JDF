import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { LayoutList, Link2, Tags } from 'lucide-react'
import { useIsPresent } from 'motion/react'
import { AdminEditor, AdminEditorActions, AdminIdentifier, AdminVisibility } from '@/shared/ui/admin-editor'
import { CatalogImage } from './CatalogImage'
import { useConfirmAdminLeave, useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { fieldsOf, labels, slugify, validate } from './classification-model'
import type { Fields, Item, indexCatalog } from './classification-model'
import { CatalogError, saveItem } from './classification-store'
import type { Catalog } from './classification-store'

const EditorImage = memo(CatalogImage)

type Props = {
  index: ReturnType<typeof indexCatalog>
  enabled?: boolean
  catalog: Catalog
  item?: Item
  onClose: () => void
  onSaved: () => void
  restoreFocus: () => void
}

export function CatalogEditor({ catalog, index, enabled, item, onClose, onSaved, restoreFocus }: Props) {
  const present = useIsPresent()
  const confirmLeave = useConfirmAdminLeave()
  const { kind } = catalog
  const { singular } = labels[kind]
  const logo = kind === 'brands'
  const [fields, setFields] = useState(() => fieldsOf(item))
  const [manual, setManual] = useState(Boolean(item))
  const [touched, setTouched] = useState(false)
  const [editingSlug, setEditingSlug] = useState(false)
  const [draft, setDraft] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const editButton = useRef<HTMLButtonElement>(null)
  const pending = useRef(false)
  const nameInput = useRef<HTMLInputElement>(null)
  const slugInput = useRef<HTMLInputElement>(null)
  const errors = useMemo(() => validate(fields, index, item?.id), [fields, index, item?.id])
  const updateImage = useCallback((image: Fields['image']) => {
    setFields(previous => ({ ...previous, image }))
  }, [])
  const dirty = JSON.stringify(fields) !== JSON.stringify(fieldsOf(item)) || draft
  const busy = saving || imageBusy
  useUnsavedChanges(present && (dirty || busy))

  function close() {
    if (present && !busy) confirmLeave(onClose)
  }

  async function save() {
    if (!present || pending.current || busy || draft) return
    setTouched(true)
    setFailure('')
    if (errors.name || errors.slug) {
      if (errors.name) nameInput.current?.focus()
      else editSlug()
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

  function editSlug() {
    setEditingSlug(true)
    requestAnimationFrame(() => slugInput.current?.focus())
  }

  const visibilityDescription = !fields.visible
    ? 'A ' + singular + ' fica oculta. Os vínculos com produtos são mantidos.'
    : enabled
      ? 'Os visitantes podem ver esta ' + singular + ' no catálogo.'
      : enabled === false
        ? 'A ' + singular + ' ficará visível ao ativar o catálogo.'
        : 'A ' + singular + ' ficará visível com o catálogo ativo.'

  return <AdminEditor title={(item ? 'Editar' : 'Nova') + ' ' + singular}
    description={logo ? 'Defina o nome e o logotipo da marca.' : 'Agrupe produtos por nome e foto.'}
    icon={logo ? Tags : LayoutList} disabled={busy} initialFocus={nameInput}
    onClose={close} restoreFocus={restoreFocus}>
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={event => { event.preventDefault(); void save() }} noValidate>
      <div className="admin-editor-fields">
        <EditorImage logo={logo} image={fields.image} disabled={busy}
          onChange={updateImage}
          onDraftChange={setDraft} onBusyChange={setImageBusy} />
        <div className="grid min-w-0 gap-1">
          <Input required ref={nameInput} label="Nome" placeholder={logo ? 'Nome da marca' : 'Nome da categoria'}
            maxLength={120} autoComplete="off" value={fields.name} disabled={busy}
            error={touched || fields.name ? errors.name : undefined}
            onChange={event => {
              setTouched(true)
              const name = event.target.value
              setFields({ ...fields, name, slug: manual ? fields.slug : slugify(name) })
            }} />
          {editingSlug ? <div className="mt-2 grid gap-1">
            <Input required ref={slugInput} label={logo ? 'Identificador' : 'Endereço'} autoComplete="off" spellCheck={false}
              maxLength={120} value={fields.slug} disabled={busy} error={errors.slug}
              onChange={event => { setManual(true); setFields({ ...fields, slug: event.target.value }) }} />
            <Button variant="ghost" size="sm" disabled={busy} className="justify-self-end"
              onClick={() => {
                setEditingSlug(false)
                requestAnimationFrame(() => editButton.current?.focus())
              }}>Concluir</Button>
          </div> : <>
            <AdminIdentifier icon={logo ? Tags : Link2} editButton={editButton} disabled={busy} onEdit={editSlug}
              value={logo ? fields.slug || 'Identificador automático' : '/categorias/' + (fields.slug || '…')} />
            {errors.slug && !errors.name && <p role="alert" className="text-body-sm text-destructive-text">{errors.slug}</p>}
          </>}
        </div>
        <AdminVisibility checked={fields.visible} disabled={busy} description={visibilityDescription}
          onChange={visible => setFields({ ...fields, visible })} />
      </div>
      <footer className="shrink-0 border-t border-border">
        {failure && <p role="alert" className="mb-3 text-body-sm text-destructive-text">{failure}</p>}
        {draft && <p role="status" className="mb-2 text-body-sm text-muted-foreground">Conclua ou cancele a seleção da imagem.</p>}
        <AdminEditorActions disabled={busy} saving={saving} canSave={dirty && !draft} onCancel={close} />
      </footer>
    </form>
  </AdminEditor>
}
