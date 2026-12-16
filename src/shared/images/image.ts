export const imageFolders = ['produtos', 'servicos', 'banners', 'portfolio'] as const
export type ImageFolder = typeof imageFolders[number]

export const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
export const maxUploadBytes = 5 * 1024 * 1024
export const maxAltLength = 300

export type ImageMetadata = {
  url: string
  fileId: string
  width: number
  height: number
  alt: string
}
