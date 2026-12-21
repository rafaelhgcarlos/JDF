import { useState } from 'react'
import { ImagePlus, Pencil } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { cn } from '@/shared/lib/utils'
import type { PublicImage } from '@/types/firebase'
import { photoSlots } from './portfolio-model'
import type { PortfolioSlot } from './portfolio-model'

const accept = { 'image/jpeg': ['.jpeg', '.jpg'], 'image/png': ['.png'], 'image/webp': ['.webp'] }

export function PortfolioPhotoControl({ slot, image, disabled, error, onOpen }: {
  slot: PortfolioSlot
  image: PublicImage | null
  disabled: boolean
  error?: string
  onOpen: (slot: PortfolioSlot, trigger: HTMLElement, file?: File) => void
}) {
  const [dropError, setDropError] = useState('')
  const label = photoSlots[slot].label
  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    accept, maxSize: 20 * 1024 * 1024, multiple: false, noClick: true, noKeyboard: true, disabled,
    onDropAccepted: ([file]) => {
      setDropError('')
      const trigger = document.getElementById('portfolio-photo-' + slot)
      if (file && trigger) onOpen(slot, trigger, file)
    },
    onDropRejected: () => setDropError('Selecione JPEG, PNG ou WebP de até 20 MiB.'),
  })
  return <div {...getRootProps({ role: 'group', 'aria-label': 'Área de envio: ' + label })} className="min-w-0">
    <input {...getInputProps()} />
    <button id={'portfolio-photo-' + slot} type="button" disabled={disabled}
      aria-label={(image ? 'Editar foto: ' : 'Adicionar foto: ') + label}
      aria-invalid={Boolean(error)} className={cn('flex min-h-19 w-full min-w-0 items-center gap-2 rounded-control border border-dashed border-input bg-background p-2 text-start hover:border-interactive-border hover:bg-muted sm:gap-3',
        image && 'border-solid border-border', error && 'border-destructive-text',
        isDragActive && (isDragReject ? 'border-destructive-text bg-destructive-surface' : 'border-interactive-border bg-muted'))}
      onClick={(event) => { setDropError(''); onOpen(slot, event.currentTarget) }}>
      <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-muted sm:size-15">
        {image ? <img src={image.url} alt="" className="size-full object-cover" /> : <ImagePlus aria-hidden="true" className="size-6 text-interactive" />}
      </div>
      <span className="min-w-0 flex-1">
        <span className="block text-label font-semibold wrap-anywhere">{label}</span>
        <span className="block text-caption text-muted-foreground">{isDragActive ? 'Solte a imagem' : image ? 'Trocar ou remover' : 'Câmera, galeria ou arraste'}</span>
      </span>
      {image && <Pencil aria-hidden="true" className="hidden size-4 shrink-0 text-interactive sm:block" />}
    </button>
    {(error || dropError) && <p role="alert" className="mt-1 text-caption text-destructive-text">{dropError || error}</p>}
  </div>
}
