import imageCompression from 'browser-image-compression'
import workerLibrary from 'browser-image-compression/dist/browser-image-compression.js?url'
import type { Area } from 'react-easy-crop'

export async function prepareImage(source: string, area: Area, type: string) {
  const image = new Image()
  image.src = source
  await image.decode()
  const scale = Math.min(1, 2400 / Math.max(area.width, area.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(area.width * scale))
  canvas.height = Math.max(1, Math.round(area.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Não foi possível recortar a imagem.')
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error('Não foi possível preparar a imagem.'))
    }, type, 0.92)
  })
  canvas.width = canvas.height = 0
  return imageCompression(new File([blob], 'imagem', { type: blob.type }), {
    maxSizeMB: 1.5, maxWidthOrHeight: 2400,
    useWebWorker: typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined',
    libURL: new URL(workerLibrary, window.location.href).href,
  })
}
