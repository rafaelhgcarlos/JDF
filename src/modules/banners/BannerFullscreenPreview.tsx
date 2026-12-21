import { Maximize2 } from 'lucide-react'
import { IconButton } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { BannerDevicePicker, BannerPreviewCanvas } from './BannerVisual'
import type { BannerDevice } from './BannerVisual'
import type { BannerContent } from './banner-model'

export function BannerFullscreenPreview({ banner, device, onDeviceChange, open, onOpenChange }: {
  banner: BannerContent
  device: BannerDevice
  onDeviceChange: (device: BannerDevice) => void
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetTrigger asChild><IconButton label="Prévia em tela cheia" title="Prévia em tela cheia" variant="outline"><Maximize2 aria-hidden="true" /></IconButton></SheetTrigger>
    <SheetContent data-banner-fullscreen="" className="flex min-w-0 flex-col gap-4 bg-background sm:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-3 pe-11">
        <div className="min-w-0">
          <SheetTitle>Prévia em tela cheia</SheetTitle>
          <SheetDescription>Confira como o banner será exibido na vitrine.</SheetDescription>
        </div>
        <BannerDevicePicker device={device} onChange={onDeviceChange} />
      </div>
      <BannerPreviewCanvas banner={banner} device={device} expanded />
    </SheetContent>
  </Sheet>
}
