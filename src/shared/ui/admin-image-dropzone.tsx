import type { Ref } from 'react'
import { ImagePlus, UploadCloud } from 'lucide-react'
import './admin-image.css'

export function AdminImageDropzone({ buttonRef, disabled, onSelect, hint }: {
  buttonRef: Ref<HTMLButtonElement>
  disabled: boolean
  onSelect: () => void
  hint: string
}) {
  return <button type="button" ref={buttonRef} disabled={disabled} onClick={onSelect}
    className="admin-dropzone grid w-full justify-items-center gap-1 p-4 text-center text-body-sm">
    <ImagePlus aria-hidden="true" className="mb-1 size-6 text-interactive" />
    <span><strong className="font-semibold text-interactive">Clique para adicionar</strong> ou arraste uma imagem</span>
    <span className="text-caption text-muted-foreground">{hint}</span>
  </button>
}

export function AdminImageDropFeedback({ rejected }: { rejected: boolean }) {
  return <div className="admin-dropzone absolute inset-0 grid place-content-center justify-items-center gap-2 text-body-sm font-semibold"
    data-invalid={rejected}>
    <UploadCloud aria-hidden="true" />
    {rejected ? 'Use uma imagem válida' : 'Solte a imagem aqui'}
  </div>
}
