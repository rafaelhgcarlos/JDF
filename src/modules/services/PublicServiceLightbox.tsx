import { useReducedMotion } from 'motion/react'
import Lightbox from 'yet-another-react-lightbox'
import Zoom from 'yet-another-react-lightbox/plugins/zoom'
import Counter from 'yet-another-react-lightbox/plugins/counter'
import type { PublicImage } from '@/types/firebase'
import 'yet-another-react-lightbox/styles.css'
import 'yet-another-react-lightbox/plugins/counter.css'

export function PublicServiceLightbox({ images, name, index, onView, onClose }: {
  images: PublicImage[]; name: string; index: number; onView: (index: number) => void; onClose: () => void
}) {
  const reducedMotion = useReducedMotion()
  const slides = images.map((image, position) => ({ src: image.url, width: image.width, height: image.height,
    alt: image.alt || `Foto ${position + 1} de ${name}` }))
  return <Lightbox open close={onClose} slides={slides} index={index} plugins={[Zoom, Counter]} className="service-lightbox"
    carousel={{ finite: true, preload: 1, imageFit: 'contain' }}
    controller={{ aria: true, closeOnBackdropClick: true, closeOnPullDown: true }}
    zoom={{ maxZoomPixelRatio: 3, scrollToZoom: true }}
    on={{ view: ({ index: next }) => onView(next) }}
    animation={reducedMotion ? { fade: 0, swipe: 0, zoom: 0 } : { fade: 180, swipe: 240, zoom: 160 }}
    labels={{ Lightbox: 'Galeria ampliada', 'Photo gallery': 'Fotografias do serviço', Previous: 'Foto anterior', Next: 'Próxima foto',
      Close: 'Fechar galeria', Slide: 'Fotografia', Carousel: 'Galeria', '{index} of {total}': '{index} de {total}',
      'Zoom in': 'Aumentar zoom', 'Zoom out': 'Diminuir zoom' }} />
}
