import { useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Eye, EyeOff, Pencil, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion, useIsPresent, useReducedMotion } from 'motion/react'
import { Dialog } from 'radix-ui'
import { Button, IconButton } from './button'
import { Switch } from './switch'
import './admin-editor.css'

type EditorProps = {
  title: string
  description: string
  icon: LucideIcon
  disabled: boolean
  initialFocus: RefObject<HTMLElement | null>
  onClose: () => void
  restoreFocus: () => void
  children: ReactNode
}

export function AdminEditor({ title, description, icon: Icon, disabled, initialFocus, onClose, restoreFocus, children }: EditorProps) {
  const reduced = useReducedMotion()
  const present = useIsPresent()
  const heading = useRef<HTMLHeadingElement>(null)
  const [height, setHeight] = useState<number>()
  const transition = { duration: reduced ? 0 : present ? 0.15 : 0.12, ease: present ? 'easeOut' as const : 'easeIn' as const }
  const overlayTransition = { duration: reduced ? 0 : 0.12, ease: 'easeOut' as const }
  const hidden = { opacity: 0, scale: reduced ? 1 : 0.975, y: reduced ? 0 : 8 }

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const resize = () => setHeight(viewport.height)
    viewport.addEventListener('resize', resize)
    return () => viewport.removeEventListener('resize', resize)
  }, [])

  return <Dialog.Root open onOpenChange={open => { if (!open) onClose() }}>
    <Dialog.Portal forceMount>
      <motion.div aria-hidden="true" className="admin-editor-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        exit={{ opacity: 0 }} transition={overlayTransition} />
      <div className="admin-editor-position" style={{ height }}>
        <Dialog.Content asChild onOpenAutoFocus={event => {
          event.preventDefault()
          const desktop = window.matchMedia?.('(min-width: 48rem)').matches
          const target = desktop ? initialFocus.current : heading.current
          target?.focus()
        }} onCloseAutoFocus={event => { event.preventDefault(); restoreFocus() }}>
          <motion.div className="admin-editor" initial={hidden} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={hidden} transition={transition}>
            <header className="flex shrink-0 items-start gap-3">
              <span className="admin-editor-icon"><Icon aria-hidden="true" className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <Dialog.Title ref={heading} tabIndex={-1} className="text-xl focus:outline-none">{title}</Dialog.Title>
                <Dialog.Description className="mt-1 text-body-sm text-muted-foreground">{description}</Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <IconButton label="Fechar" disabled={disabled} className="-me-2 text-muted-foreground"><X aria-hidden="true" /></IconButton>
              </Dialog.Close>
            </header>
            {children}
          </motion.div>
        </Dialog.Content>
      </div>
    </Dialog.Portal>
  </Dialog.Root>
}

export function AdminIdentifier({ icon: Icon, value, disabled, onEdit, editButton }: {
  icon: LucideIcon
  value: string
  disabled: boolean
  onEdit: () => void
  editButton: RefObject<HTMLButtonElement | null>
}) {
  return <div className="flex min-w-0 items-center gap-2 text-caption text-muted-foreground">
    <Icon aria-hidden="true" className="size-4 shrink-0" />
    <output className="min-w-0 flex-1 wrap-anywhere font-medium">{value}</output>
    <Button ref={editButton} variant="ghost" size="sm" className="shrink-0 px-2 text-caption text-interactive"
      disabled={disabled} onClick={onEdit}><Pencil aria-hidden="true" />Editar</Button>
  </div>
}

export function AdminVisibility({ checked, disabled, description, onChange }: {
  checked: boolean
  disabled: boolean
  description: string
  onChange: (checked: boolean) => void
}) {
  const Icon = checked ? Eye : EyeOff
  return <label className="flex min-w-0 cursor-pointer items-center gap-3 has-disabled:cursor-not-allowed">
    <Icon className="size-5 shrink-0 text-interactive" aria-hidden="true" />
    <span className="grid flex-1 gap-1">
      <span className="text-label font-semibold">{checked ? 'Visível' : 'Oculta'} na loja</span>
      <span className="text-body-sm text-muted-foreground">{description}</span>
    </span>
    <Switch className="admin-visibility" aria-label="Visível na loja" checked={checked} disabled={disabled} onCheckedChange={onChange} />
  </label>
}

export function AdminEditorActions({ disabled, saving, canSave, onCancel }: {
  disabled: boolean
  saving: boolean
  canSave: boolean
  onCancel: () => void
}) {
  return <div className="flex justify-end gap-3">
    <Button variant="outline" className="flex-1 md:flex-none" disabled={disabled} onClick={onCancel}>Cancelar</Button>
    <Button type="submit" className="admin-save flex-1 md:min-w-28 md:flex-none" loading={saving}
      disabled={disabled || !canSave}>{saving ? 'Salvando…' : 'Salvar'}</Button>
  </div>
}
