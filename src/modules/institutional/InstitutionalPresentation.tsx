import { useEffect, useRef, useState } from 'react'
import { Dialog } from 'radix-ui'
import { ArrowLeft, ArrowRight, Maximize, Play, X } from 'lucide-react'
import { flushSync } from 'react-dom'
import { Button, IconButton } from '@/shared/ui/button'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { InstitutionalSection } from './InstitutionalSection'
import type { InstitutionalSlide } from './institutional-model'

export function InstitutionalPresentation({ slides }: { slides: InstitutionalSlide[] }) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const ownedFullscreen = useRef(false)
  const presenting = useRef(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const slideRef = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const current = Math.min(index, Math.max(0, slides.length - 1))
  const active = slides[current]

  function move(delta: number) { setIndex((old) => Math.max(0, Math.min(slides.length - 1, old + delta))) }

  function close() {
    presenting.current = false
    setOpen(false)
    if (ownedFullscreen.current && document.fullscreenElement) void document.exitFullscreen?.().catch(() => {})
    ownedFullscreen.current = false
  }

  async function enterFullscreen() {
    if (!document.documentElement.requestFullscreen || document.fullscreenElement) return
    try {
      await document.documentElement.requestFullscreen()
      if (presenting.current) ownedFullscreen.current = true
      else if (document.fullscreenElement) await document.exitFullscreen?.()
    } catch { /* O diálogo ocupa a viewport como alternativa. */ }
  }

  function start() {
    presenting.current = true
    setIndex(0)
    flushSync(() => setOpen(true))
    void enterFullscreen()
  }

  useEffect(() => {
    if (!open) return
    function changed() {
      if (ownedFullscreen.current && !document.fullscreenElement) {
        ownedFullscreen.current = false
        presenting.current = false
        setOpen(false)
      }
    }
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [open])

  useEffect(() => { if (open) slideRef.current?.scrollTo?.(0, 0) }, [open, current])
  useEffect(() => () => { presenting.current = false; if (ownedFullscreen.current && document.fullscreenElement) void document.exitFullscreen?.().catch(() => {}) }, [])

  if (!active) return null
  return <Dialog.Root open={open} onOpenChange={(value) => { if (!value) close() }}>
    <Button ref={trigger} size="lg" aria-haspopup="dialog" aria-expanded={open} onClick={start}><Play aria-hidden="true" /> Iniciar apresentação</Button>
    <Dialog.Portal>
      <Dialog.Overlay className="institutional-presentation-overlay" />
      <Dialog.Content className="institutional-presentation" onOpenAutoFocus={(event) => { event.preventDefault(); slideRef.current?.focus() }}
        onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus() }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); move(1) }
          if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); move(-1) }
          if (event.key === 'Home') { event.preventDefault(); setIndex(0) }
          if (event.key === 'End') { event.preventDefault(); setIndex(slides.length - 1) }
        }}>
        <Dialog.Title className="sr-only">Apresentação institucional da JDF</Dialog.Title>
        <Dialog.Description className="sr-only">Use as setas para navegar e Escape para sair.</Dialog.Description>
        <header className="institutional-slide-header">
          <BrandLogo surface="theme" size="sm" decorative />
          <div className="flex items-center gap-1">
            <IconButton label="Tela cheia" title="Tela cheia" onClick={() => void enterFullscreen()}><Maximize aria-hidden="true" /></IconButton>
            <IconButton label="Sair da apresentação" title="Sair (Esc)" onClick={close}><X aria-hidden="true" /></IconButton>
          </div>
        </header>
        <div className="institutional-stage" ref={slideRef} tabIndex={-1} onTouchStart={(event) => { const point = event.touches[0]; if (point) touch.current = { x: point.clientX, y: point.clientY } }}
          onTouchEnd={(event) => { const point = event.changedTouches[0]; const startPoint = touch.current; touch.current = null; if (point && startPoint) {
            const dx = point.clientX - startPoint.x; const dy = point.clientY - startPoint.y
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1)
          } }}>
          <div className="institutional-slide" key={active.id}><InstitutionalSection slide={active} mode="slide" /></div>
        </div>
        <footer className="institutional-slide-controls">
          <IconButton variant="outline" label="Slide anterior" disabled={current === 0} onClick={() => move(-1)}><ArrowLeft aria-hidden="true" /></IconButton>
          <div className="institutional-progress-wrap"><p role="status">{current + 1} / {slides.length} <span>· {active.heading}</span></p><progress value={current + 1} max={slides.length} aria-label="Progresso da apresentação" /></div>
          <IconButton variant="outline" label="Próximo slide" disabled={current === slides.length - 1} onClick={() => move(1)}><ArrowRight aria-hidden="true" /></IconButton>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
