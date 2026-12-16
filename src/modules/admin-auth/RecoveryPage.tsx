import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { AuthPanel } from './AuthLayout'
import { useAdminAuth } from './admin-auth-context'
import { authMessage, recoverySchema } from './auth-form'

const resendDelay = 60_000

export function RecoveryPage() {
  const { session } = useAdminAuth()
  const location = useLocation()
  const [sent, setSent] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const nextSend = useRef(0)
  const sending = useRef(false)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(recoverySchema), defaultValues: { email: '' },
  })

  useEffect(() => {
    if (seconds === 0) return
    const timer = window.setTimeout(() => setSeconds(Math.max(0, Math.ceil((nextSend.current - Date.now()) / 1000))), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])

  function submit(event: FormEvent<HTMLFormElement>) {
    void handleSubmit(async ({ email }) => {
      if (sending.current || Date.now() < nextSend.current) return
      sending.current = true
      try {
        await session.recover(email)
        nextSend.current = Date.now() + resendDelay
        setSeconds(resendDelay / 1000)
        setSent(true)
      } catch (error) {
        setError('root', { message: authMessage(error) })
      } finally {
        sending.current = false
      }
    })(event)
  }

  return (
    <AuthPanel
      title={sent ? 'Confira seu e-mail' : 'Esqueceu sua senha?'}
      description={sent ? 'Se houver uma conta com esse e-mail, você receberá as instruções para redefinir sua senha.' : 'Informe seu e-mail para receber as instruções de recuperação de senha.'}
    >
      <form noValidate onSubmit={submit} className="mt-[clamp(1rem,3dvh,2rem)] grid gap-[clamp(0.75rem,2dvh,1.25rem)] text-start lg:mt-8 lg:gap-5">
        <Input {...register('email')} label="E-mail" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required readOnly={isSubmitting || seconds > 0} error={errors.email?.message} leading={<Mail className="size-4" />} className="min-h-13" />
        {sent && <p role="status" className="flex items-center gap-2 rounded-control bg-success-surface px-4 py-3 text-body-sm text-success"><CheckCircle2 aria-hidden="true" className="size-4 shrink-0" /> Solicitação recebida.</p>}
        {errors.root?.message && <p role="alert" className="rounded-control bg-destructive-surface px-4 py-3 text-body-sm text-destructive-text">{errors.root.message}</p>}
        <Button type="submit" size="lg" className="min-h-13 w-full" loading={isSubmitting} disabled={seconds > 0}>
          {isSubmitting ? 'Enviando…' : seconds > 0 ? `Reenviar em ${seconds}s` : sent ? 'Reenviar instruções' : 'Enviar instruções'}
        </Button>
      </form>
      <Link to="/admin/login" state={location.state} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-control text-label font-semibold text-interactive hover:underline"><ArrowLeft aria-hidden="true" className="size-4" /> Voltar ao login</Link>
    </AuthPanel>
  )
}
