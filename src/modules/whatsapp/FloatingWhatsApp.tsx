import { useRef, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Textarea } from '@/shared/ui/textarea'
import { WhatsAppIcon } from './WhatsAppIcon'
import type { WhatsAppQuote } from './whatsapp'
import './floating-whatsapp.css'

function QuoteContent({ quote }: { quote: WhatsAppQuote }) {
  const message = useRef<HTMLTextAreaElement>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle')

  async function copy() {
    setCopyState('copying')
    try {
      await navigator.clipboard.writeText(quote.message)
      setCopyState('copied')
    } catch {
      message.current?.focus()
      message.current?.select()
      setCopyState('manual')
    }
  }

  return <>
    <DialogTitle>Fale com a JDF</DialogTitle>
    <DialogDescription>Abra uma conversa pelo WhatsApp e ajuste a mensagem antes de enviar.</DialogDescription>
    <div className="mt-5">
      <Textarea ref={message} label="Mensagem sugerida" value={quote.message} readOnly rows={5} />
      <p role="status" className="mt-2 text-body-sm text-muted-foreground">
        {copyState === 'copied' ? 'Mensagem copiada.' : copyState === 'manual' ? 'O navegador bloqueou a cópia. O texto está selecionado para copiar manualmente.' : ''}
      </p>
    </div>
    <DialogFooter className="grid grid-cols-1 justify-stretch sm:flex sm:justify-end">
      <Button variant="outline" loading={copyState === 'copying'} onClick={copy}><Copy aria-hidden="true" /> Copiar mensagem</Button>
      <a href={quote.href} target="_blank" rel="noopener noreferrer" className={buttonVariants()}><WhatsAppIcon /> Abrir WhatsApp</a>
    </DialogFooter>
  </>
}

export function FloatingWhatsApp({ quote }: { quote: WhatsAppQuote }) {
  return <Dialog>
    <DialogTrigger asChild>
      <button type="button" className="floating-whatsapp" aria-label="Fale conosco pelo WhatsApp">
        <WhatsAppIcon className="floating-whatsapp-icon" />
        <span className="floating-whatsapp-label" aria-hidden="true">Fale conosco</span>
      </button>
    </DialogTrigger>
    <DialogContent><QuoteContent key={quote.message} quote={quote} /></DialogContent>
  </Dialog>
}
