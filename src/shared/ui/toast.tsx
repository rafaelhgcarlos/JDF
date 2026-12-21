import type { CSSProperties } from 'react'
import { Toaster, toast } from 'sonner'
import { useTheme } from '@/shared/theme/theme-context'

export { toast }

const toastStyle: CSSProperties & Record<`--${string}`, string> = {
  '--normal-bg': 'var(--surface-elevated)',
  '--normal-text': 'var(--foreground)',
  '--normal-border': 'var(--border)',
  '--success-bg': 'var(--success-surface)',
  '--success-text': 'var(--success)',
  '--success-border': 'var(--success)',
  '--info-bg': 'var(--muted)',
  '--info-text': 'var(--interactive)',
  '--info-border': 'var(--interactive-border)',
  '--warning-bg': 'var(--warning-surface)',
  '--warning-text': 'var(--warning)',
  '--warning-border': 'var(--warning)',
  '--error-bg': 'var(--destructive-surface)',
  '--error-text': 'var(--destructive-text)',
  '--error-border': 'var(--destructive-text)',
  '--border-radius': 'var(--radius)',
  fontFamily: 'var(--font-sans)',
}

export function Toast({ position = 'bottom-right' }: { position?: 'bottom-right' | 'top-right' }) {
  const { resolvedTheme } = useTheme()

  return (
    <Toaster
      theme={resolvedTheme}
      position={position}
      richColors
      closeButton
      containerAriaLabel="Notificações"
      hotkey={['altKey', 'KeyN']}
      mobileOffset={position === 'top-right' ? { top: 'calc(4.5rem + env(safe-area-inset-top))' } : { bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      offset={position === 'top-right' ? { top: 'calc(5.5rem + env(safe-area-inset-top))' } : { bottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      toastOptions={{
        closeButtonAriaLabel: 'Fechar notificação',
        style: toastStyle,
        classNames: { toast: 'jdf-toast', closeButton: 'jdf-toast-close' },
      }}
    />
  )
}
