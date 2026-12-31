import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Camera, Crop, RefreshCw, Trash2 } from 'lucide-react'
import { AdminImageDropFeedback, AdminImageDropzone } from '@/shared/ui/admin-image-dropzone'
import { useDropzone } from 'react-dropzone'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { imageTypes, maxAltLength } from '@/shared/images/image'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Fields } from './classification-model'

const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))
const maxSize = 20 * 1024 * 1024
const invalidFile = 'Selecione uma imagem JPEG, PNG ou WebP de até 20 MiB por vez.'

type Props = {
  logo: boolean
  image: Fields['image']
  disabled: boolean
  onChange: (image: Fields['image']) => void
  onDraftChange: (draft: boolean) => void
  onBusyChange: (busy: boolean) => void
}

export function CatalogImage({ logo, image, disabled, onChange, onDraftChange, onBusyChange }: Props) {
  const { state } = useAdminAuth()
  const [file, setFile] = useState<File>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const camera = useRef<HTMLInputElement>(null)
  const select = useRef<HTMLButtonElement>(null)
  const request = useRef<AbortController>(null)
  useEffect(() => () => request.current?.abort(), [])

  function choose(next: File) {
    if (!imageTypes.includes(next.type) || !next.size || next.size > maxSize) {
      setError(invalidFile)
      return
    }
    setError('')
    setFile(next)
    onDraftChange(true)
  }

  const { getRootProps, getInputProps, open, isDragActive, isDragReject } = useDropzone({
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] },
    maxSize, minSize: 1, multiple: false, noClick: true, noKeyboard: true, disabled: disabled || Boolean(file),
    onDropAccepted: ([next]) => { if (next) choose(next) },
    onDropRejected: () => setError(invalidFile),
  })

  async function recrop() {
    if (!image || request.current) return
    const controller = new AbortController()
    request.current = controller
    setError('')
    setLoading(true)
    onBusyChange(true)
    try {
      const response = await fetch(image.url, { signal: controller.signal, headers: { Accept: imageTypes.join(',') } })
      if (!response.ok) throw new Error()
      const blob = await response.blob()
      if (!controller.signal.aborted) choose(new File([blob], 'foto', { type: blob.type }))
    } catch {
      if (!controller.signal.aborted) setError('Não foi possível abrir a foto. Selecione outra imagem para recortar.')
    } finally {
      request.current = null
      if (!controller.signal.aborted) {
        setLoading(false)
        onBusyChange(false)
      }
    }
  }

  function finish() {
    setFile(undefined)
    onDraftChange(false)
    requestAnimationFrame(() => select.current?.focus())
  }

  async function upload(next: File, alt: string, progress: (percent: number) => void) {
    if (state.kind !== 'authorized') throw new Error('Entre novamente no painel.')
    const form = new FormData()
    form.set('file', next)
    form.set('alt', alt)
    const path = logo ? 'marcas&target=brand' : 'categorias&target=category'
    const result = await sendImage('/api/images?folder=' + path, await adminToken(state.identity.uid), form, progress)
    if (!result) throw new Error('Não foi possível concluir o envio.')
    const { fileId, ...metadata } = result
    onChange({ ...metadata, id: fileId })
    finish()
  }

  return <section aria-label={logo ? 'Logotipo' : 'Imagem'} className="grid min-w-0 gap-2">
    <h3 className="text-label font-semibold">{logo ? 'Logotipo' : 'Imagem'}</h3>
    {file ? <>
      <Suspense fallback={<><Skeleton className="h-36 w-full" /><Button variant="ghost" onClick={finish}>Cancelar seleção</Button></>}>
        <ImageUploader onCancelSelection={finish} initialFile={file} preserveAspect={logo} aspect={1}
          value={image ? { ...image, fileId: image.id } : null}
          onUpload={upload} onBusyChange={onBusyChange} saveLabel={logo ? 'Usar logotipo' : 'Usar imagem'} />
      </Suspense>
    </> : <>
      <div {...getRootProps({ role: 'group', 'aria-label': 'Envio de imagem' })} className="relative min-w-0">
        <input {...getInputProps({ 'aria-label': 'Galeria' })} />
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={event => {
          const next = event.target.files?.[0]
          if (next) choose(next)
          event.target.value = ''
        }} />
        {image ? <div className="flex flex-wrap items-center gap-3">
          <img className={logo ? 'catalog-logo size-24 rounded-control object-contain p-2' : 'size-24 rounded-control object-cover'}
            src={image.url} alt={image.alt} />
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            <Button ref={select} variant="outline" size="sm" disabled={disabled} onClick={open}>
              <RefreshCw aria-hidden="true" />Substituir
            </Button>
            {!logo && <Button variant="ghost" size="sm" loading={loading} disabled={disabled} onClick={() => void recrop()}>
              <Crop aria-hidden="true" />{loading ? 'Abrindo…' : 'Recortar'}
            </Button>}
            <Button variant="ghost" size="sm" disabled={disabled} onClick={() => {
              setError('')
              onChange(null)
              requestAnimationFrame(() => select.current?.focus())
            }}><Trash2 aria-hidden="true" />Remover</Button>
          </div>
        </div> : <AdminImageDropzone buttonRef={select} disabled={disabled} onSelect={open}
          hint="JPEG, PNG ou WebP · Até 20 MiB" />}
        {isDragActive && <AdminImageDropFeedback rejected={isDragReject} />}
      </div>
      <Button variant="ghost" size="sm" className="justify-self-center md:hidden" disabled={disabled} onClick={() => camera.current?.click()}>
        <Camera aria-hidden="true" />Usar câmera
      </Button>
      {error && <p role="alert" className="text-body-sm text-destructive-text">{error}</p>}
      {image && <Input label="Texto alternativo" maxLength={maxAltLength} disabled={disabled}
        hint="Descreva a imagem para quem usa leitor de tela." value={image.alt}
        onChange={event => onChange({ ...image, alt: event.target.value })} />}
    </>}
  </section>
}
