import { useReducedMotion } from 'motion/react'
import { ArrowDown, ImageOff, RefreshCw } from 'lucide-react'
import { IconButton } from '@/shared/ui/button'
import Lightbox from 'yet-another-react-lightbox'
import type { SlideImage } from 'yet-another-react-lightbox'
import Zoom from 'yet-another-react-lightbox/plugins/zoom'
import Captions from 'yet-another-react-lightbox/plugins/captions'
import Counter from 'yet-another-react-lightbox/plugins/counter'
import 'yet-another-react-lightbox/styles.css'
import 'yet-another-react-lightbox/plugins/captions.css'
import 'yet-another-react-lightbox/plugins/counter.css'
import './portfolio-lightbox.css'

export function PortfolioLightbox({ slides, index, onClose, onView, publicView = false, pagination }: {
  slides: SlideImage[]; index: number; onClose: () => void; onView?: (index: number) => void; publicView?: boolean
  pagination?: { loading: boolean; failed: boolean; onLoad: () => void }
}) {
  const reducedMotion = useReducedMotion()
  return <Lightbox open close={onClose} slides={slides} index={index} plugins={[Zoom, Captions, Counter]}
    className={publicView ? 'public-portfolio-lightbox' : undefined}
    render={publicView ? { iconError: () => <div role="status" className="grid justify-items-center gap-3 px-3 py-4 text-center leading-normal text-white">
      <ImageOff aria-hidden="true" className="size-8" /> Fotografia indisponível
    </div> } : undefined}
    on={onView ? { view: ({ index: current }) => onView(current) } : undefined}
    toolbar={pagination ? { buttons: [<div key="portfolio-pagination" className="flex items-center">
      <IconButton label={pagination.failed ? 'Tentar carregar mais trabalhos' : 'Carregar mais trabalhos'}
        title={pagination.failed ? 'Tentar novamente' : 'Carregar mais trabalhos'} loading={pagination.loading} onClick={pagination.onLoad}
        className="text-white hover:bg-white/15 hover:text-white">
        {pagination.failed ? <RefreshCw aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
      </IconButton>
      <span role="status" className="sr-only">{pagination.loading ? 'Carregando mais trabalhos…' : pagination.failed ? 'Não foi possível carregar mais trabalhos.' : ''}</span>
    </div>, 'close'] } : undefined}
    carousel={{ finite: true, preload: 1, imageFit: 'contain' }}
    controller={{ aria: true, closeOnBackdropClick: true, closeOnPullDown: true }}
    zoom={{ maxZoomPixelRatio: 3, scrollToZoom: !publicView }}
    captions={{ descriptionTextAlign: 'center', descriptionMaxLines: 3, showToggle: true }}
    animation={reducedMotion ? { fade: 0, swipe: 0, zoom: 0 } : { fade: 200, swipe: 250, zoom: 200 }}
    labels={{ Lightbox: 'Galeria ampliada', 'Photo gallery': 'Fotografias do portfólio', Previous: 'Foto anterior',
      Next: 'Próxima foto', Close: 'Fechar galeria', Slide: 'Fotografia', Carousel: 'Galeria',
      '{index} of {total}': '{index} de {total}', 'Zoom in': 'Aumentar zoom', 'Zoom out': 'Diminuir zoom',
      'Show captions': 'Mostrar legendas', 'Hide captions': 'Ocultar legendas', Caption: 'Legenda' }} />
}
