import type { CSSProperties } from 'react'
import { Toaster, toast } from 'sonner'

export { toast }

const toastStyle: CSSProperties & Record<`--${string}`, string> = {
  '--normal-bg': 'var(--surface)',
  '--normal-text': 'var(--foreground)',
  '--normal-border': 'var(--border)',
  '--success-bg': 'var(--success-surface)',
  '--success-text': 'var(--success)',
  '--success-border': 'var(--success)',
  '--info-bg': 'var(--muted)',
  '--info-text': 'var(--secondary-hover)',
  '--info-border': 'var(--secondary)',
  '--warning-bg': 'var(--warning-surface)',
  '--warning-text': 'var(--warning)',
  '--warning-border': 'var(--warning)',
  '--error-bg': 'var(--destructive-surface)',
  '--error-text': 'var(--destructive)',
  '--error-border': 'var(--destructive)',
  '--border-radius': 'var(--radius)',
  fontFamily: 'var(--font-sans)',
}

export function Toast() {
  return (
    <Toaster
      theme="light"
      position="bottom-right"
      richColors
      closeButton
      containerAriaLabel="Notificações"
      hotkey={['altKey', 'KeyN']}
      mobileOffset={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      offset={{ bottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      toastOptions={{
        closeButtonAriaLabel: 'Fechar notificação',
        style: toastStyle,
        classNames: { toast: 'jdf-toast', closeButton: 'jdf-toast-close' },
      }}
    />
  )
}
