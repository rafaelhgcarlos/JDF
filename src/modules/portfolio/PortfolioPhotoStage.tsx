import { useRef, useState } from 'react'
import { Camera, Crop, ImagePlus, Maximize2, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { Button, IconButton } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { imageTypes } from '@/shared/images/image'
import { cn } from '@/shared/lib/utils'
import type { PublicImage } from '@/types/firebase'
import { PortfolioMedia } from './PortfolioMedia'
import { photoSlots, slotsForLayout } from './portfolio-model'
import type { PortfolioErrors, PortfolioFields, PortfolioSlot } from './portfolio-model'

const accept = { 'image/jpeg': ['.jpeg', '.jpg'], 'image/png': ['.png'], 'image/webp': ['.webp'] }
const maxSize = 20 * 1024 * 1024
const invalidFile = 'Selecione JPEG, PNG ou WebP de até 20 MiB.'

type PhotoAction = (slot: PortfolioSlot, trigger: HTMLElement) => void
type Props = {
  fields: PortfolioFields
  errors: PortfolioErrors
  disabled: boolean
  mobile?: boolean
  onOpen: (slot: PortfolioSlot, trigger: HTMLElement, file?: File) => void
  onCrop: PhotoAction
  onZoom: PhotoAction
  onRemove: PhotoAction
  onCaptions: PhotoAction
}

function EmptyPhoto({ slot, disabled, error, onChoose, mobile }: {
  slot: PortfolioSlot; disabled: boolean; error?: string; mobile?: boolean
  onChoose: (file: File, trigger: HTMLElement) => void
}) {
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const galleryTrigger = useRef<HTMLButtonElement>(null)
  const cameraTrigger = useRef<HTMLButtonElement>(null)
  const single = slot === 'image'
  const label = photoSlots[slot].label
  return <div role="group" aria-label={'Área de envio: ' + label}
    className={cn('relative flex h-full min-h-0 min-w-0 flex-col items-center justify-center rounded-control border border-dashed border-input bg-surface p-2 text-center sm:p-4',
      mobile && 'rounded-xl bg-muted/45 p-3',
      error && 'border-destructive-text bg-destructive-surface/30')}>
    <input ref={gallery} type="file" aria-label={'Galeria: ' + label} accept={imageTypes.join(',')} hidden onChange={(event) => {
      const file = event.target.files?.[0]
      if (file && galleryTrigger.current) onChoose(file, galleryTrigger.current)
      event.target.value = ''
    }} />
    <input ref={camera} type="file" aria-label={'Câmera: ' + label} accept="image/*" capture="environment" hidden onChange={(event) => {
      const file = event.target.files?.[0]
      if (file && cameraTrigger.current) onChoose(file, cameraTrigger.current)
      event.target.value = ''
    }} />
    {mobile ? <>
      <button ref={galleryTrigger} id={'portfolio-photo-' + slot} type="button" disabled={disabled} aria-invalid={Boolean(error)}
        aria-describedby={error ? 'portfolio-photo-error-' + slot : undefined} aria-label={'Galeria: ' + label}
        className="absolute inset-0 cursor-pointer rounded-xl outline-offset-[-3px] hover:bg-surface/25 disabled:cursor-not-allowed" onClick={() => gallery.current?.click()} />
      <div aria-hidden="true" className="pointer-events-none relative z-0 flex min-w-0 flex-col items-center gap-2">
        <span className="grid size-13 shrink-0 place-items-center rounded-full bg-surface text-interactive"><ImagePlus className="size-7" /></span>
        <span className={cn('font-heading font-bold', single ? 'text-h5' : 'text-label')}>{single ? 'Adicione uma foto' : label}</span>
        <span className="text-caption text-muted-foreground">Toque para escolher.</span>
      </div>
      <div className={cn('pointer-events-none relative mt-4 flex items-center justify-center gap-2', !single && 'flex-col')}>
        <span aria-hidden="true" className="pointer-events-none inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-label font-semibold whitespace-nowrap text-primary-foreground">Galeria</span>
        <Button ref={cameraTrigger} variant="outline" size="sm" disabled={disabled} aria-label={'Câmera: ' + label} className="pointer-events-auto relative z-10 shrink-0 gap-1 px-3 whitespace-nowrap" onClick={() => camera.current?.click()}><Camera aria-hidden="true" /> Câmera</Button>
      </div>
    </> : <>
    <button ref={galleryTrigger} id={'portfolio-photo-' + slot} type="button" disabled={disabled} aria-invalid={Boolean(error)}
      aria-describedby={error ? 'portfolio-photo-error-' + slot : undefined}
      aria-label={'Selecionar fotos: ' + label}
      className="group/empty flex w-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-control outline-offset-[-3px] disabled:cursor-not-allowed sm:gap-3"
      onClick={() => gallery.current?.click()}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-interactive motion-safe:transition-transform group-hover/empty:scale-105 sm:size-14"><ImagePlus aria-hidden="true" className="size-6 sm:size-7" /></span>
      <span className="font-heading text-label font-bold sm:text-h5">{single ? 'Adicione suas fotos' : label}</span>
      <span className="max-w-56 text-caption text-muted-foreground sm:text-body-sm">{single ? 'Arraste uma imagem até aqui ou escolha na galeria.' : 'Arraste uma foto até aqui.'}</span>
      <span className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-2 text-caption font-semibold text-primary-foreground group-hover/empty:bg-primary-hover sm:px-4 sm:text-label">Selecionar fotos</span>
    </button>
    <Button ref={cameraTrigger} variant="ghost" size="sm" disabled={disabled} className="shrink-0 gap-1 px-2 text-caption text-interactive sm:text-label" onClick={() => camera.current?.click()}>
      <Camera aria-hidden="true" /> {single ? 'Usar câmera' : 'Câmera'}
    </Button>
    </>}
  </div>
}

const floatingButton = 'bg-transparent text-white hover:bg-white/20 hover:text-white focus-visible:outline-white'

function PhotoActions({ slot, disabled, onOpen, onCrop, onZoom, onRemove, onCaptions, inline = false }: Pick<Props, 'disabled' | 'onOpen' | 'onCrop' | 'onZoom' | 'onRemove' | 'onCaptions'> & { slot: PortfolioSlot; inline?: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const label = photoSlots[slot].label
  const actionClass = inline ? 'text-foreground [&_svg]:size-5' : floatingButton
  if (slot === 'image') return <div className={inline ? 'flex w-full items-center justify-around gap-1' : 'absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center rounded-control bg-black/75 p-0.5 text-white shadow-overlay sm:bottom-3'} role="group" aria-label="Ações da fotografia">
    <IconButton id={'portfolio-photo-' + slot} label="Substituir foto" title="Substituir foto" className={actionClass} disabled={disabled} onClick={(event) => onOpen(slot, event.currentTarget)}><ImagePlus aria-hidden="true" /></IconButton>
    <IconButton label="Recortar foto" title="Recortar foto" className={actionClass} disabled={disabled} onClick={(event) => onCrop(slot, event.currentTarget)}><Crop aria-hidden="true" /></IconButton>
    <IconButton label="Ampliar foto" title="Ampliar foto" className={actionClass} disabled={disabled} onClick={(event) => onZoom(slot, event.currentTarget)}><Maximize2 aria-hidden="true" /></IconButton>
    <IconButton label="Editar legenda e texto alternativo" title="Editar legenda e texto alternativo" className={actionClass} disabled={disabled} onClick={(event) => onCaptions(slot, event.currentTarget)}><Pencil aria-hidden="true" /></IconButton>
    <IconButton label="Remover foto" title="Remover foto" className={actionClass} disabled={disabled} onClick={(event) => onRemove(slot, event.currentTarget)}><Trash2 aria-hidden="true" /></IconButton>
  </div>

  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button ref={trigger} id={'portfolio-photo-' + slot} size="sm" variant={inline ? 'outline' : 'ghost'} disabled={disabled}
        aria-label={'Ações da foto: ' + label} className={inline ? 'w-full min-w-0 gap-1 px-2 whitespace-nowrap' : 'gap-1 bg-black/75 px-2 text-caption text-white shadow-overlay hover:bg-black/90 hover:text-white sm:px-3 sm:text-label'}>
        <MoreHorizontal aria-hidden="true" /> Editar {label.toLocaleLowerCase('pt-BR')}
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align={slot === 'beforeImage' ? 'start' : 'end'}>
      <DropdownMenuItem onSelect={() => { if (trigger.current) onOpen(slot, trigger.current) }}><ImagePlus aria-hidden="true" /> Substituir foto</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => { if (trigger.current) onCrop(slot, trigger.current) }}><Crop aria-hidden="true" /> Recortar foto</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => { if (trigger.current) onZoom(slot, trigger.current) }}><Maximize2 aria-hidden="true" /> Ampliar foto</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => { if (trigger.current) onCaptions(slot, trigger.current) }}><Pencil aria-hidden="true" /> Editar legenda e alt</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className="text-destructive-text" onSelect={() => { if (trigger.current) onRemove(slot, trigger.current) }}><Trash2 aria-hidden="true" /> Remover foto</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
}

function FilledPhoto({ slot, image, actions }: { slot: PortfolioSlot; image: PublicImage; actions: Props }) {
  return <div className={cn('relative min-h-0 min-w-0 overflow-hidden bg-muted', actions.mobile && 'rounded-xl')}>
    <img src={image.url} alt={image.alt} width={image.width} height={image.height} draggable={false} className="size-full object-cover" />
    <button type="button" disabled={actions.disabled} aria-label={'Alterar foto: ' + photoSlots[slot].label}
      className="absolute inset-0 cursor-pointer outline-offset-[-3px] motion-safe:transition-colors hover:bg-black/10 disabled:cursor-not-allowed"
      onClick={(event) => actions.onOpen(slot, event.currentTarget)} />
    {slot === 'image' ? !actions.mobile && <PhotoActions {...actions} slot={slot} /> : <>
      <span className="pointer-events-none absolute start-2 top-2 rounded-control bg-black/70 px-2 py-1 text-caption font-bold text-white">{photoSlots[slot].label}</span>
      <div className="absolute bottom-2 start-2 z-10 sm:bottom-3 sm:start-3"><PhotoActions {...actions} slot={slot} /></div>
    </>}
  </div>
}

export function PortfolioPhotoStage(props: Props) {
  const { fields, errors, disabled, onOpen, mobile } = props
  const [dropError, setDropError] = useState('')
  const slots = slotsForLayout(fields.layout)
  const comparison = fields.layout === 'comparison'
  const completePair = comparison && fields.beforeImage && fields.afterImage
  const empty = slots.every((slot) => !fields[slot])
  const mobileToolbar = mobile && (completePair || !comparison && fields.image)

  function open(slot: PortfolioSlot, trigger: HTMLElement, file?: File) {
    setDropError('')
    onOpen(slot, trigger, file)
  }

  function choose(slot: PortfolioSlot, file: File, trigger: HTMLElement) {
    if (!imageTypes.includes(file.type) || file.size === 0 || file.size > maxSize) {
      setDropError(invalidFile)
      return
    }
    open(slot, trigger, file)
  }

  const { getRootProps, rootRef, isDragActive, isDragReject } = useDropzone({
    accept, maxSize, multiple: false, noClick: true, noKeyboard: true, disabled,
    onDropAccepted: ([file], event) => {
      const bounds = rootRef.current?.getBoundingClientRect()
      const x = 'clientX' in event ? event.clientX : undefined
      const slot = comparison ? (bounds && typeof x === 'number' && x >= bounds.left + bounds.width / 2 ? 'afterImage' : 'beforeImage') : 'image'
      const trigger = document.getElementById('portfolio-photo-' + slot)
      if (file && trigger) choose(slot, file, trigger)
    },
    onDropRejected: () => setDropError(invalidFile),
  })
  const actions = { ...props, onOpen: open }

  return <>
    <div {...getRootProps({ role: 'group', 'aria-label': 'Prévia interativa das fotografias' })}
      className={cn('relative isolate grid aspect-[4/3] min-w-0 overflow-hidden bg-muted', comparison && !completePair && 'grid-cols-2 gap-1 p-1 sm:gap-2 sm:p-2',
        mobile && 'rounded-xl bg-transparent', mobile && comparison && !completePair && 'gap-2 p-0',
        mobile && empty && 'portfolio-mobile-photo-empty', mobile && !empty && !mobileToolbar && 'min-h-60')}>
      {completePair ? <>
        <PortfolioMedia fields={fields} />
        {!mobile && <>
          <div className="absolute bottom-2 start-2 z-10 sm:bottom-3 sm:start-3"><PhotoActions {...actions} slot="beforeImage" /></div>
          <div className="absolute bottom-2 end-2 z-10 sm:bottom-3 sm:end-3"><PhotoActions {...actions} slot="afterImage" /></div>
        </>}
      </> : slots.map((slot) => {
        const image = fields[slot]
        return image ? <FilledPhoto key={slot} slot={slot} image={image} actions={actions} /> : <EmptyPhoto key={slot} slot={slot} disabled={disabled} error={errors[slot]} mobile={mobile} onChoose={(file, trigger) => choose(slot, file, trigger)} />
      })}
      {isDragActive && <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 z-20 grid gap-2 bg-background/85 p-2 sm:p-3', comparison && 'grid-cols-2')}>
        {slots.map((slot) => <div key={slot} className={cn('flex flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed p-2 text-center font-bold', isDragReject ? 'border-destructive-text text-destructive-text' : 'border-interactive-border text-interactive')}>
          <ImagePlus className="size-7" /> {isDragReject ? 'Arquivo inválido' : comparison ? 'Solte a foto: ' + photoSlots[slot].label : 'Solte a foto aqui'}
        </div>)}
      </div>}
    </div>
    {mobileToolbar && <div className={cn('grid min-w-0 gap-2', comparison && 'grid-cols-2')}>
      {slots.map((slot) => <PhotoActions key={slot} {...actions} slot={slot} inline />)}
    </div>}
    {(dropError || slots.some((slot) => !fields[slot] && errors[slot])) && <div className="space-y-1 border-t border-border px-3 py-2 text-caption text-destructive-text">
      {dropError && <p role="alert">{dropError}</p>}
      {slots.map((slot) => !fields[slot] && errors[slot] && <p key={slot} id={'portfolio-photo-error-' + slot} role="alert">{errors[slot]}</p>)}
    </div>}
  </>
}
