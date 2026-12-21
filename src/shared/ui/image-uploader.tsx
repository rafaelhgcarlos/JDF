import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import Cropper from 'react-easy-crop'
import type { Area } from 'react-easy-crop'
import { Camera, ImagePlus, Trash2 } from 'lucide-react'
import { Button } from './button'
import { Input } from './input'
import { imageTypes, maxAltLength } from '../images/image'
import type { ImageMetadata } from '../images/image'
import { prepareImage } from '../images/prepare-image'

type ImageUploaderProps = {
  value: ImageMetadata | null
  onUpload: (file: File, alt: string, progress: (percent: number) => void) => Promise<void>
  onRemove?: () => Promise<void>
  onBusyChange?: (busy: boolean) => void
  initialFile?: File
  aspect?: number
  compact?: boolean
  saveLabel?: string
}

export function ImageUploader({ value, onUpload, onRemove, onBusyChange, initialFile, aspect = 4 / 3, compact = false, saveLabel }: ImageUploaderProps) {
  const id = useId()
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const select = useRef<HTMLButtonElement>(null)
  const zoomInput = useRef<HTMLInputElement>(null)
  const area = useRef<Area>(null)
  const [draft, setDraft] = useState<{ url: string; type: string } | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [alt, setAlt] = useState('')
  const [phase, setPhase] = useState<'preparing' | 'uploading' | 'removing' | null>(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState<'upload' | 'remove' | null>(null)
  const [status, setStatus] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const busy = phase !== null

  useEffect(() => {
    if (!draft) return
    zoomInput.current?.focus()
    return () => URL.revokeObjectURL(draft.url)
  }, [draft])

  function choose(file?: File) {
    if (!file || busy) return
    setError('')
    setRetry(null)
    setStatus('')
    setConfirmRemove(false)
    if (!imageTypes.includes(file.type) || file.size === 0 || file.size > 20 * 1024 * 1024) {
      setError('Selecione uma imagem JPEG, PNG ou WebP de até 20 MiB.')
      return
    }
    area.current = null
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setAlt(value?.alt ?? '')
    setDraft({ url: URL.createObjectURL(file), type: file.type })
  }

  const chooseInitialFile = useEffectEvent((file: File) => choose(file))
  useEffect(() => {
    if (!initialFile) return
    const frame = requestAnimationFrame(() => chooseInitialFile(initialFile))
    return () => cancelAnimationFrame(frame)
  }, [initialFile])

  function fromInput(event: ChangeEvent<HTMLInputElement>) {
    choose(event.target.files?.[0])
    event.target.value = ''
  }

  async function save() {
    if (!draft || busy) return
    setError('')
    setRetry(null)
    setStatus('')
    if (!area.current) {
      setError('Não foi possível carregar a prévia. Selecione outra imagem.')
      return
    }
    setPhase('preparing')
    onBusyChange?.(true)
    try {
      const file = await prepareImage(draft.url, area.current, draft.type)
      setProgress(0)
      setPhase('uploading')
      await onUpload(file, alt.trim(), setProgress)
      setDraft(null)
      setStatus('Imagem salva.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível salvar a imagem.')
      setRetry('upload')
    } finally {
      setPhase(null)
      onBusyChange?.(false)
      requestAnimationFrame(() => select.current?.focus())
    }
  }

  async function remove() {
    if (busy || !onRemove) return
    setError('')
    setRetry(null)
    setStatus('')
    setPhase('removing')
    onBusyChange?.(true)
    try {
      await onRemove()
      setStatus('Imagem removida.')
      setConfirmRemove(false)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível remover a imagem.')
      setRetry('remove')
    } finally {
      setPhase(null)
      onBusyChange?.(false)
      requestAnimationFrame(() => select.current?.focus())
    }
  }

  return (
    <div className="grid min-w-0 gap-4 rounded-panel border border-border bg-surface p-4 sm:p-5">
      {compact && draft ? null : value ? (
        <figure className="grid min-w-0 gap-2">
          <img src={value.url} alt={value.alt} width={value.width} height={value.height} loading="lazy" className="max-h-64 w-auto max-w-full rounded-control object-contain" />
          <figcaption className="text-body-sm text-muted-foreground">Imagem atual · {value.width} × {value.height} px</figcaption>
        </figure>
      ) : <p className="text-body-sm text-muted-foreground">Nenhuma imagem salva.</p>}

      <div
        className={compact && draft ? 'grid gap-2' : 'grid gap-3 rounded-control border border-dashed border-border bg-muted p-3 sm:p-4'}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files[0]) }}
      >
        {!(compact && draft) && <p className="text-body-sm">Arraste uma imagem ou selecione uma foto. JPEG, PNG ou WebP, até 20 MiB antes do recorte.</p>}
        <input ref={gallery} type="file" accept={imageTypes.join(',')} onChange={fromInput} hidden />
        <input ref={camera} type="file" accept="image/*" capture="environment" onChange={fromInput} hidden />
        <div className="flex flex-wrap gap-2">
          <Button ref={select} disabled={busy} variant="outline" onClick={() => gallery.current?.click()}>
            <ImagePlus aria-hidden="true" /> {compact && draft ? 'Escolher outra foto' : value ? 'Selecionar substituta' : 'Escolher na galeria'}
          </Button>
          <Button disabled={busy} variant="outline" onClick={() => camera.current?.click()}><Camera aria-hidden="true" /> Usar câmera</Button>
          {value && onRemove && !draft && !confirmRemove && (
            <Button disabled={busy} variant="ghost" onClick={() => {
              setError('')
              setRetry(null)
              setConfirmRemove(true)
              requestAnimationFrame(() => document.getElementById(id + '-confirm')?.focus())
            }}><Trash2 aria-hidden="true" /> Remover imagem</Button>
          )}
        </div>
      </div>

      {draft && (
        <div className="grid min-w-0 gap-3">
          <p id={id + '-instructions'} className="text-body-sm text-muted-foreground">Arraste ou use as setas na prévia para posicionar a foto.</p>
          <div className="relative h-52 overflow-hidden rounded-control bg-muted sm:h-72" aria-describedby={id + '-instructions'}>
            <Cropper image={draft.url} crop={crop} zoom={zoom} aspect={aspect}
              classes={{ containerClassName: 'jdf-crop-handle', cropAreaClassName: 'focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white' }}
              cropperProps={{ role: 'group', 'aria-label': 'Posição do recorte', 'aria-describedby': id + '-instructions', tabIndex: busy ? -1 : 0 }}
              onCropChange={setCrop} onZoomChange={setZoom}
              onCropAreaChange={(_, pixels) => { area.current = pixels }}
              onCropComplete={(_, pixels) => { area.current = pixels }}
              mediaProps={{ alt: 'Prévia do recorte', onError: () => setError('A foto não pôde ser aberta. Selecione outra imagem.') }}
            />
            {busy && <div className="absolute inset-0" aria-hidden="true" />}
          </div>
          <label className="grid gap-1 text-label font-semibold">
            Zoom do recorte
            <input ref={zoomInput} type="range" className="min-h-11 w-full accent-primary" min={1} max={3} step={0.05} value={zoom}
              disabled={busy} onChange={(event) => setZoom(Number(event.target.value))} />
          </label>
          <Input label="Texto alternativo" hint="Descreva o conteúdo da foto para quem usa leitor de tela." value={alt}
            maxLength={maxAltLength} disabled={busy} onChange={(event) => setAlt(event.target.value)} />
          <div className="flex flex-wrap gap-2">
            {retry !== 'upload' && <Button disabled={busy} onClick={() => void save()}>{saveLabel ?? (value ? 'Substituir imagem' : 'Salvar imagem')}</Button>}
            <Button variant="outline" disabled={busy} onClick={() => { setDraft(null); setError(''); setRetry(null); select.current?.focus() }}>Cancelar recorte</Button>
          </div>
        </div>
      )}

      {confirmRemove && (
        <div className="grid gap-2">
          <p className="text-body-sm">Remover a imagem atual?</p>
          <div className="flex flex-wrap gap-2">
            {retry !== 'remove' && <Button id={id + '-confirm'} variant="destructive" disabled={busy} onClick={() => void remove()}>Confirmar remoção</Button>}
            <Button variant="outline" disabled={busy} onClick={() => { setConfirmRemove(false); setError(''); setRetry(null); select.current?.focus() }}>Cancelar remoção</Button>
          </div>
        </div>
      )}

      <div role="status" className="text-body-sm">
        {phase === 'preparing' && 'Recortando e comprimindo a imagem…'}
        {phase === 'uploading' && (progress === 100 ? 'Confirmando o envio e salvando os metadados…' : 'Enviando imagem…')}
        {phase === 'removing' && 'Removendo imagem…'}
        {!busy && status}
      </div>
      {phase === 'uploading' && <div className="flex items-center gap-3">
        <progress aria-label="Progresso do envio" value={progress} max={100} className="min-w-0 flex-1 accent-primary" />
        <span aria-hidden="true" className="text-caption tabular-nums">{progress}%</span>
      </div>}
      {error && (
        <div className="grid justify-items-start gap-2">
          <p role="alert" className="text-body-sm text-destructive-text">{error}</p>
          {retry && <Button variant="outline" disabled={busy} onClick={() => void (retry === 'upload' ? save() : remove())}>Tentar novamente</Button>}
        </div>
      )}
    </div>
  )
}
