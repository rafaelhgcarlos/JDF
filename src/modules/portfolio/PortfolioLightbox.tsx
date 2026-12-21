import { useReducedMotion } from 'motion/react'
import Lightbox from 'yet-another-react-lightbox'
import type { SlideImage } from 'yet-another-react-lightbox'
import Zoom from 'yet-another-react-lightbox/plugins/zoom'
import Captions from 'yet-another-react-lightbox/plugins/captions'
import Counter from 'yet-another-react-lightbox/plugins/counter'
import 'yet-another-react-lightbox/styles.css'
import 'yet-another-react-lightbox/plugins/captions.css'
import 'yet-another-react-lightbox/plugins/counter.css'
import './portfolio-lightbox.css'

export function PortfolioLightbox({ slides, index, onClose }: { slides: SlideImage[]; index: number; onClose: () => void }) {
  const reducedMotion = useReducedMotion()
  return <Lightbox open close={onClose} slides={slides} index={index} plugins={[Zoom, Captions, Counter]}
    carousel={{ finite: true, preload: 1, imageFit: 'contain' }}
    controller={{ aria: true, closeOnBackdropClick: true, closeOnPullDown: true }}
    zoom={{ maxZoomPixelRatio: 3, scrollToZoom: true }}
    captions={{ descriptionTextAlign: 'center', descriptionMaxLines: 3, showToggle: true }}
    animation={reducedMotion ? { fade: 0, swipe: 0, zoom: 0 } : { fade: 200, swipe: 250, zoom: 200 }}
    labels={{ Lightbox: 'Galeria ampliada', 'Photo gallery': 'Fotografias do portfólio', Previous: 'Foto anterior',
      Next: 'Próxima foto', Close: 'Fechar galeria', Slide: 'Fotografia', Carousel: 'Galeria',
      '{index} of {total}': '{index} de {total}', 'Zoom in': 'Aumentar zoom', 'Zoom out': 'Diminuir zoom',
      'Show captions': 'Mostrar legendas', 'Hide captions': 'Ocultar legendas', Caption: 'Legenda' }} />
}
