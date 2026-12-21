import { useRef, useState } from 'react'
import { ImagePlus, UploadCloud } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import { BannerPreviewCanvas } from './BannerVisual'
import type { BannerDevice } from './BannerVisual'
import type { BannerContent, BannerTextField } from './banner-model'

type Props = {
  banner: BannerContent
  device: BannerDevice
  onEditText: (field: BannerTextField) => void
  onImage: (trigger: HTMLElement, file?: File) => void
  disabled: boolean
}

const acceptedImages = { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] }

export function BannerEditingCanvas({ banner, device, onEditText, onImage, disabled }: Props) {
  const upload = useRef<HTMLButtonElement>(null)
  const [dropError, setDropError] = useState('')
  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    accept: acceptedImages, maxSize: 20 * 1024 * 1024, multiple: false, noClick: true, noKeyboard: true, disabled,
    onDropAccepted: ([file]) => {
      setDropError('')
      if (file && upload.current) onImage(upload.current, file)
    },
    onDropRejected: () => setDropError('Solte uma imagem JPEG, PNG ou WebP de até 20 MiB.'),
  })
  return <>
    <div {...getRootProps({ role: 'group', 'aria-label': 'Área da prévia para envio de imagens' })} className="relative min-w-0">
      <input {...getInputProps()} />
      <BannerPreviewCanvas banner={banner} device={device} onEditText={disabled ? undefined : onEditText} />
      {isDragActive && <div aria-hidden="true" className={cn('pointer-events-none absolute inset-2 grid place-items-center rounded-panel border-2 border-dashed bg-surface/90 p-4 text-center',
        isDragReject ? 'border-destructive-text text-destructive-text' : 'border-interactive-border text-interactive')}>
        <div className="grid justify-items-center gap-2"><UploadCloud className="size-8" /> <p className="font-semibold">{isDragReject ? 'Use uma imagem válida' : 'Solte a foto para recortar'}</p></div>
      </div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-1 border-t border-border px-3 py-1.5 sm:px-4">
      <p className="min-w-0 flex-1 text-caption text-muted-foreground">Clique nos textos para editar. Arraste uma foto sobre a prévia.</p>
      <Button ref={upload} variant="ghost" size="sm" className="gap-1.5 px-2 text-caption" disabled={disabled}
        onClick={(event) => { setDropError(''); onImage(event.currentTarget) }}><ImagePlus aria-hidden="true" /> {banner.image ? 'Trocar foto' : 'Adicionar foto'}</Button>
      {dropError && <p role="alert" className="w-full text-body-sm text-destructive-text">{dropError}</p>}
    </div>
  </>
}
