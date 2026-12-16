import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useBlocker } from 'react-router'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Button } from '@/shared/ui/button'

type SaveChanges = () => Promise<void>
type LeaveAction = () => void
type Guard = {
  register: (save?: SaveChanges) => () => void
  confirmLeave: (action: LeaveAction) => void
}

const UnsavedChangesContext = createContext<Guard | null>(null)

function useGuard() {
  const guard = useContext(UnsavedChangesContext)
  if (!guard) throw new Error('A proteção de alterações deve ser usada dentro do painel administrativo.')
  return guard
}

/** Registre a edição enquanto houver alterações. A função de salvamento deve rejeitar se a validação ou a gravação falhar. */
export function useUnsavedChanges(dirty: boolean, save?: SaveChanges) {
  const { register } = useGuard()
  const saveRef = useRef(save)
  const canSave = Boolean(save)

  useLayoutEffect(() => { saveRef.current = save }, [save])
  useLayoutEffect(() => {
    if (dirty) return register(canSave ? async () => { await saveRef.current?.() } : undefined)
  }, [canSave, dirty, register])
}

/** Use para ações que encerram a edição sem passar primeiro pelo roteador, como sair da conta. */
export function useConfirmAdminLeave() {
  return useGuard().confirmLeave
}

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const [forms, setForms] = useState<ReadonlyMap<symbol, SaveChanges | undefined>>(() => new Map())
  const [action, setAction] = useState<LeaveAction | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const previousFocus = useRef<HTMLElement | null>(null)
  const cancelled = useRef(false)
  const dirty = forms.size > 0
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && (
    currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search
  ))

  const register = useCallback((save?: SaveChanges) => {
    const key = Symbol()
    setForms((current) => new Map(current).set(key, save))
    return () => setForms((current) => {
      const next = new Map(current)
      next.delete(key)
      return next
    })
  }, [])

  useEffect(() => {
    if (!dirty) return
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [dirty])

  const confirmLeave = useCallback((next: LeaveAction) => {
    if (dirty) setAction(() => next)
    else next()
  }, [dirty])
  const guard = useMemo(() => ({ register, confirmLeave }), [register, confirmLeave])

  const open = blocker.state === 'blocked' || action !== null
  const saves = [...forms.values()]
  const canSave = saves.length > 0 && saves.every((save): save is SaveChanges => save !== undefined)

  function cancel() {
    cancelled.current = true
    setError(false)
    setAction(null)
    if (blocker.state === 'blocked') blocker.reset()
  }

  function leave() {
    setError(false)
    setAction(null)
    if (blocker.state === 'blocked') {
      if (action) blocker.reset()
      else blocker.proceed()
    }
    action?.()
  }

  async function saveAndLeave() {
    if (!canSave || saving) return
    setSaving(true)
    setError(false)
    try {
      for (const save of saves) await save()
      leave()
    } catch {
      setError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <UnsavedChangesContext value={guard}>
      {children}
      <AlertDialog open={open}>
        <AlertDialogContent
          className="admin-palette"
          onOpenAutoFocus={() => {
            cancelled.current = false
            previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (cancelled.current && previousFocus.current?.isConnected) previousFocus.current.focus()
          }}
          onEscapeKeyDown={(event) => {
            event.preventDefault()
            if (!saving) cancel()
          }}
        >
          <AlertDialogTitle>Alterações não salvas</AlertDialogTitle>
          <AlertDialogDescription>
            {canSave ? 'Salve suas alterações antes de sair ou descarte o que foi editado.' : 'Você pode voltar à edição para salvar ou sair e descartar suas alterações.'}
          </AlertDialogDescription>
          {error && <p role="alert" className="mt-3 text-body-sm text-destructive-text">Não foi possível salvar. Suas alterações continuam nesta página.</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving} onClick={cancel}>Voltar à edição</AlertDialogCancel>
            <Button variant="destructive" disabled={saving} onClick={leave}>Descartar e sair</Button>
            {canSave && <Button loading={saving} onClick={() => void saveAndLeave()}>{saving ? 'Salvando…' : 'Salvar e sair'}</Button>}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </UnsavedChangesContext>
  )
}
