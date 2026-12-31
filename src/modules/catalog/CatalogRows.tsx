import { useRef } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ArrowDown, ArrowUp, Ellipsis, Eye, EyeOff, GripVertical, ImageOff, Pencil, Trash2 } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/shared/lib/utils'
import { IconButton } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { visible } from './classification-model'
import type { Item, Kind } from './classification-model'

type Props = {
  items: Item[]
  kind: Kind
  busy: boolean
  organizing: boolean
  onOrganize: (id: string) => void
  onChange: (items: Item[]) => void
  onEdit: (item: Item, trigger: HTMLElement) => void
  onToggle: (item: Item) => void
  onDelete: (item: Item, trigger: HTMLElement) => void
}

function Row({ item, index, move, ...props }: Omit<Props, 'onChange'> & {
  item: Item; index: number; move: (from: number, to: number) => void
}) {
  const { kind, items, busy, organizing, onEdit, onToggle, onDelete, onOrganize } = props
  const reduced = useReducedMotion()
  const menu = useRef<HTMLButtonElement>(null)
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } =
    useSortable({ id: item.id, disabled: !organizing || busy })
  const shown = visible(item)
  const logo = kind === 'brands'
  const Status = shown ? Eye : EyeOff
  const info = <span className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
    <span className={cn('grid size-11 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-muted sm:size-13',
      logo && item.image && 'catalog-logo')}>
      {item.image ? <img src={item.image.url} alt={item.image.alt} loading="lazy" className={cn('size-full min-h-0', logo ? 'object-contain p-1.5' : 'object-cover')} />
        : <ImageOff aria-hidden="true" className="size-5 text-muted-foreground" />}
    </span>
    <span className="grid min-w-0 flex-1 gap-0.5 text-start sm:grid-cols-[minmax(0,1fr)_9rem] sm:items-center sm:gap-3">
      <span className="grid min-w-0 gap-0.5">
        <span className="line-clamp-2 wrap-anywhere text-body-sm font-semibold text-foreground sm:text-[15px]">{item.name}</span>
        <span className="truncate text-caption font-normal text-muted-foreground">{item.slug}</span>
      </span>
      <span className={cn('inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-caption font-medium sm:px-2.5 sm:py-1', shown ? 'bg-success-surface text-success' : 'bg-muted text-muted-foreground')}>
        <Status className="size-3.5" aria-hidden="true" />{shown ? 'Visível' : 'Oculta'}
      </span>
    </span>
  </span>

  return <li ref={setNodeRef} className={cn('relative flex min-w-0 items-center gap-0.5 bg-surface sm:gap-3 sm:px-5',
    !organizing && 'transition-colors hover:bg-muted/45 focus-within:bg-muted/45',
    isDragging && 'z-10 rounded-control shadow-overlay ring-1 ring-focus')}
    style={{ transform: transform ? 'translate3d(0,' + transform.y + 'px,0)' : undefined, transition: reduced ? undefined : transition }}>
    {organizing ? <>
      <IconButton label={'Reordenar ' + item.name} ref={setActivatorNodeRef} className="touch-none text-muted-foreground"
        data-drag-handle={item.id} disabled={busy} {...attributes} {...listeners}><GripVertical aria-hidden="true" /></IconButton>
      <div className="flex min-w-0 flex-1 py-3">{info}</div>
      <div className="grid sm:flex">
        <IconButton label={'Mover ' + item.name + ' para cima'} disabled={busy || index === 0} onClick={() => move(index, index - 1)}><ArrowUp aria-hidden="true" /></IconButton>
        <IconButton label={'Mover ' + item.name + ' para baixo'} disabled={busy || index === items.length - 1} onClick={() => move(index, index + 1)}><ArrowDown aria-hidden="true" /></IconButton>
      </div>
    </> : <>
      <IconButton label={'Organizar a partir de ' + item.name} disabled={busy || items.length < 2}
        className="text-muted-foreground max-sm:w-9 max-sm:min-w-9" onClick={() => onOrganize(item.id)}><GripVertical aria-hidden="true" /></IconButton>
      <button type="button" aria-label={'Editar ' + item.name} disabled={busy}
        className="flex min-w-0 flex-1 items-center rounded-control py-3 outline-offset-[-3px]"
        onClick={event => onEdit(item, event.currentTarget)}>{info}</button>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <IconButton label={'Ações de ' + item.name} ref={menu} className="text-muted-foreground" disabled={busy}><Ellipsis aria-hidden="true" /></IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onEdit(item, menu.current!)}><Pencil aria-hidden="true" />Editar</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onToggle(item)}>
            {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}{shown ? 'Ocultar' : 'Tornar visível'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive-text" onSelect={() => onDelete(item, menu.current!)}>
            <Trash2 aria-hidden="true" />Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>}
  </li>
}

export function CatalogRows(props: Props) {
  const { items, onChange } = props
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const indexOf = (id: string | number) => items.findIndex(item => item.id === id)
  function move(from: number, to: number) {
    if (from >= 0 && to >= 0 && from !== to) onChange(arrayMove(items, from, to))
  }
  return <DndContext sensors={sensors} collisionDetection={closestCenter}
    onDragEnd={({ active, over }) => { if (over) move(indexOf(active.id), indexOf(over.id)) }}
    accessibility={{
      screenReaderInstructions: { draggable: 'Use Espaço para pegar e soltar, setas para mover e Escape para cancelar.' },
      announcements: {
        onDragStart: ({ active }) => 'Registro selecionado na posição ' + (indexOf(active.id) + 1),
        onDragOver: ({ over }) => over ? 'Posição ' + (indexOf(over.id) + 1) : undefined,
        onDragEnd: ({ over }) => over ? 'Movido para a posição ' + (indexOf(over.id) + 1) : 'Movimento cancelado.',
        onDragCancel: () => 'Movimento cancelado.',
      },
    }}>
    <SortableContext items={items} strategy={verticalListSortingStrategy}>
      {!props.organizing && <div aria-hidden="true" className="hidden items-center gap-3 border-b border-border bg-header-surface px-5 py-3 text-caption font-semibold text-muted-foreground sm:flex">
        <span className="w-11 text-center">Ordem</span>
        <span className="flex-1">{props.kind === 'brands' ? 'Marca' : 'Categoria'}</span>
        <span className="w-36">Visibilidade</span>
        <span className="w-11 text-center">Ações</span>
      </div>}
      <ul className="divide-y divide-border">
        {items.map((item, index) => <Row key={item.id} {...props} index={index} item={item} move={move} />)}
      </ul>
    </SortableContext>
  </DndContext>
}
