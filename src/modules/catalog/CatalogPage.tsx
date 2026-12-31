import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownUp, ChevronLeft, ChevronRight, LayoutList, Plus, Search, SlidersHorizontal, Tags, X } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { toast } from 'sonner'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { Button, IconButton } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { useConfirmAdminLeave, useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { readSettings } from '@/modules/company-settings/settings-store'
import { CatalogEditor } from './CatalogEditor'
import { CatalogRows } from './CatalogRows'
import { fieldsOf, indexCatalog, labels, normalize, visible } from './classification-model'
import type { Item, Kind } from './classification-model'
import { CatalogError, deleteItem, InUse, inUse, listCatalog, reorder, saveItem } from './classification-store'
import type { Catalog } from './classification-store'
import './catalog.css'

const pageSize = 20
const StableRows = memo(CatalogRows)
const emptyItems: Item[] = []
type Removal = { item: Item; blocked: boolean }

function CatalogPage({ kind }: { kind: Kind }) {
  const { title, singular, description } = labels[kind]
  const Icon = kind === 'brands' ? Tags : LayoutList
  const [catalog, setCatalog] = useState<Catalog>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<{ item?: Item }>()
  const [order, setOrder] = useState<Item[]>()
  const [removal, setRemoval] = useState<Removal>()
  const [busy, setBusy] = useState(false)
  const [enabled, setEnabled] = useState<boolean>()
  const loading = useRef<{ kind: Kind; attempt: number; data: Promise<Catalog> } | null>(null)
  const pending = useRef(false)
  const trigger = useRef<HTMLElement | null>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const confirmLeave = useConfirmAdminLeave()
  const items = catalog?.items ?? emptyItems
  const changed = order?.some((item, index) => item.id !== items[index]?.id) ?? false
  useUnsavedChanges(changed || busy)

  useEffect(() => {
    let active = true
    // O StrictMode repete a montagem. Reutilize somente a leitura em andamento.
    if (loading.current?.kind !== kind || loading.current.attempt !== attempt) {
      loading.current = { kind, attempt, data: listCatalog(kind) }
    }
    const request = loading.current
    void request.data.then(data => { if (active) setCatalog(data) }, () => {
      if (active) setError('Não foi possível carregar a lista. Confira a conexão e tente novamente.')
    }).finally(() => { if (loading.current === request) loading.current = null })
    return () => { active = false }
  }, [kind, attempt])

  useEffect(() => {
    if (!catalog) return
    let active = true
    void readSettings(true).then(settings => {
      if (active) setEnabled(settings?.catalogEnabled === true)
    }, () => { if (active) setEnabled(undefined) })
    return () => { active = false }
  }, [catalog])

  const index = useMemo(() => indexCatalog(items), [items])
  const filtered = useMemo(() => {
    const term = normalize(search)
    if (!term && filter === 'all') return items
    return index.entries.filter(({ item, name }) =>
      (filter === 'all' || visible(item) === (filter === 'visible')) &&
      (name.includes(term) || item.slug.includes(term))).map(({ item }) => item)
  }, [filter, search, index, items])
  const count = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, count - 1)
  const rows = useMemo(() => order ?? filtered.slice(current * pageSize, (current + 1) * pageSize), [order, filtered, current])

  function restoreFocus() {
    requestAnimationFrame(() => {
      const target = trigger.current
      if (target?.isConnected && !target.matches(':disabled')) target.focus({ preventScroll: true })
      else heading.current?.focus({ preventScroll: true })
    })
  }

  function reset() {
    setSearch('')
    setFilter('all')
    setPage(0)
  }

  const refresh = useCallback(async () => {
    try {
      setCatalog(await listCatalog(kind))
    } catch {
      setCatalog(undefined)
      setError('Alteração salva. Não foi possível atualizar a lista. Tente novamente.')
    }
  }, [kind])

  const perform = useCallback(async (operation: () => Promise<unknown>, message?: string) => {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      await operation()
      if (message) {
        setOrder(undefined)
        setRemoval(undefined)
        toast.success(message)
        await refresh()
      }
    } catch (failure) {
      if (failure instanceof InUse) setRemoval(current => current && { ...current, blocked: true })
      else setError(failure instanceof CatalogError ? failure.message : 'Não foi possível concluir a operação. Tente novamente.')
    } finally {
      setBusy(false)
      pending.current = false
    }
  }, [refresh])

  const edit = useCallback((item: Item | undefined, origin: HTMLElement) => {
    trigger.current = origin
    setError('')
    setEditing({ item })
  }, [])

  const organize = useCallback((id?: string) => {
    setOrder(items)
    setError('')
    if (id) requestAnimationFrame(() => {
      const handle = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-drag-handle]'))
        .find(element => element.dataset.dragHandle === id)
      handle?.focus()
    })
  }, [items])

  const toggle = useCallback((item: Item) => {
    if (!catalog) return
    const show = !visible(item)
    void perform(() => saveItem(catalog, { ...fieldsOf(item), visible: show }, item), show ? 'Registro visível na loja.' : 'Registro ocultado.')
  }, [catalog, perform])

  const checkRemoval = useCallback((item: Item, origin: HTMLElement) => {
    trigger.current = origin
    void perform(async () => {
      const blocked = await inUse(kind, item.id)
      setRemoval({ item, blocked })
    })
  }, [kind, perform])

  function createButton() {
    return <Button disabled={busy || !catalog} onClick={event => edit(undefined, event.currentTarget)}>
      <Plus aria-hidden="true" />Nova {singular}
    </Button>
  }

  return <section className="catalog-page mx-auto max-w-6xl min-w-0" aria-labelledby="catalog-title">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-1 max-sm:basis-full">
        <h2 id="catalog-title" ref={heading} tabIndex={-1} className="text-2xl lg:sr-only">{title}</h2>
        <p className="mt-1 text-body-sm text-muted-foreground lg:mt-0">{description}</p>
      </div>
      {!order && items.length > 0 && createButton()}
    </header>
    <div className="catalog-list overflow-hidden rounded-panel border border-border bg-surface">
      {!catalog && !error && <div role="status" aria-label="Carregando registros" className="grid gap-5 p-5">
        <Skeleton className="h-11 w-full rounded-control" />
        {[1, 2, 3, 4].map(n => <div className="flex items-center gap-4" key={n}>
          <Skeleton className="size-12 shrink-0 rounded-control" />
          <div className="grid flex-1 gap-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>)}
      </div>}
      {error && !removal && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-4 text-body-sm text-destructive-text">
        <p>{error}</p>
        <Button variant="outline" onClick={() => {
          confirmLeave(() => { setOrder(undefined); setCatalog(undefined); setError(''); setAttempt(value => value + 1) })
        }}>Atualizar lista</Button>
      </div>}
      {catalog && !items.length && <div className="grid justify-items-center gap-3 px-4 py-9 text-center">
        <span className="admin-editor-icon"><Icon className="size-5" aria-hidden="true" /></span>
        <h3 className="text-h4">Nenhuma {singular} cadastrada</h3>
        <p className="mb-1 max-w-sm text-body-sm text-muted-foreground">Cadastre a primeira {singular} para começar a organizar o catálogo.</p>
        {createButton()}
      </div>}
      {catalog && items.length > 0 && <>
        {order ? <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div className="min-w-0">
            <h3 className="text-label font-semibold">Organizar {title.toLowerCase()}</h3>
            <p className="mt-1 text-body-sm text-muted-foreground">Arraste pela alça ou use as setas. A ordem inclui todos os registros.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" disabled={busy} onClick={() => { setOrder(undefined); setError('') }}>Cancelar</Button>
            <Button loading={busy} disabled={!changed} onClick={() => void perform(() => reorder(catalog, order), 'Ordem salva.')}>
              {busy ? 'Salvando…' : 'Salvar ordem'}
            </Button>
          </div>
        </div> : <div className="grid gap-3 border-b border-border p-3 sm:p-5">
          <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Input ref={searchInput} type="search" aria-label="Buscar por nome ou identificador" placeholder="Buscar por nome"
              trailing={search && <IconButton label="Limpar busca" onClick={() => {
                setSearch('')
                setPage(0)
                searchInput.current?.focus()
              }}><X aria-hidden="true" /></IconButton>}
              leading={<Search className="size-4" />} value={search} onChange={event => { setSearch(event.target.value); setPage(0) }} />
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[12rem_auto]">
              <div className="relative min-w-0">
                <Select className="ps-9" aria-label="Visibilidade" value={filter} onChange={event => { setFilter(event.target.value); setPage(0) }}>
                  <option value="all">Todas</option><option value="visible">Visíveis</option><option value="hidden">Ocultas</option>
                </Select>
                <SlidersHorizontal aria-hidden="true" className="pointer-events-none absolute start-3 top-3.5 size-4 text-muted-foreground" />
              </div>
              <Button variant="outline" disabled={items.length < 2 || busy} onClick={() => organize()}><ArrowDownUp aria-hidden="true" />Organizar</Button>
            </div>
          </div>
        </div>}
        {busy && !order && !removal && <p role="status" className="px-4 py-2 text-body-sm text-muted-foreground">Atualizando…</p>}
        {rows.length ? <StableRows kind={kind} items={rows} busy={busy} organizing={Boolean(order)}
          onEdit={edit} onToggle={toggle} onDelete={checkRemoval} onOrganize={organize} onChange={setOrder} />
          : <div className="grid justify-items-center gap-3 px-4 py-8 text-center">
            <Search className="size-5 text-muted-foreground" aria-hidden="true" />
            <h3 className="text-h5">Nenhum resultado</h3>
            <p className="text-body-sm text-muted-foreground">Confira o nome ou ajuste a visibilidade.</p>
            <Button onClick={reset}>Limpar busca e filtros</Button>
          </div>}
        {!order && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-caption text-muted-foreground sm:px-5">
          <span aria-live="polite">{filtered.length} de {items.length} {title.toLowerCase()}</span>
          {(search || filter !== 'all') && <Button size="sm" variant="ghost" onClick={reset}><X aria-hidden="true" />Limpar filtros</Button>}
          {count > 1 && <nav aria-label="Paginação" className="flex items-center gap-2">
            <IconButton label="Página anterior" disabled={!current || busy} onClick={() => setPage(current - 1)}><ChevronLeft aria-hidden="true" /></IconButton>
            <span className="text-body-sm">Página {current + 1} de {count}</span>
            <IconButton label="Próxima página" disabled={current + 1 === count || busy} onClick={() => setPage(current + 1)}><ChevronRight aria-hidden="true" /></IconButton>
          </nav>}
        </div>}
      </>}
    </div>
    <AnimatePresence>
      {catalog && editing && <CatalogEditor catalog={catalog} index={index} enabled={enabled} item={editing.item} onClose={() => setEditing(undefined)}
        restoreFocus={restoreFocus} onSaved={() => {
          setEditing(undefined)
          toast.success(editing.item ? 'Alterações salvas.' : 'Cadastro concluído.')
          void perform(refresh)
        }} />}
    </AnimatePresence>
    {catalog && removal && <AlertDialog open onOpenChange={open => { if (!open && !busy) setRemoval(undefined) }}>
      <AlertDialogContent onCloseAutoFocus={event => { event.preventDefault(); restoreFocus() }}>
        <AlertDialogTitle className="wrap-anywhere">{removal.blocked ? 'Exclusão bloqueada' : 'Excluir ' + removal.item.name + '?'}</AlertDialogTitle>
        <AlertDialogDescription>{removal.blocked
          ? 'Há produtos vinculados a este registro. A verificação inclui rascunhos e arquivados. Você pode ocultá-lo e manter os vínculos.'
          : 'A exclusão é permanente. Para manter o registro, escolha ocultá-lo no menu de ações.'}</AlertDialogDescription>
        {error && <p role="alert" className="mt-3 text-body-sm text-destructive-text">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{removal.blocked ? 'Fechar' : 'Cancelar'}</AlertDialogCancel>
          {removal.blocked ? visible(removal.item) && <Button loading={busy} onClick={() => toggle(removal.item)}>Ocultar</Button>
            : <Button variant="destructive" loading={busy} onClick={() => void perform(() => deleteItem(catalog, removal.item), 'Registro excluído.')}>Excluir</Button>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>}
  </section>
}

export function CategoriesPage() { return <CatalogPage kind="categories" /> }
export function BrandsPage() { return <CatalogPage kind="brands" /> }
