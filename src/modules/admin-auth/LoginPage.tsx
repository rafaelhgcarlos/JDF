import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { Controller, useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { Button, IconButton } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Label } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { AuthPanel } from './AuthLayout'
import { useAdminAuth } from './admin-auth-context'
import { authMessage, loginSchema } from './auth-form'

export function LoginPage() {
  const { state, session } = useAdminAuth()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const reduceMotion = useReducedMotion()
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
  })
  const busy = isSubmitting || state.kind === 'authenticating'

  const submit = handleSubmit(async (values) => {
    try {
      await session.signIn(values)
    } catch (error) {
      setError('root', { message: authMessage(error) })
    }
  })

  return (
    <AuthPanel title="Bem-vindo de volta" description="Entre para gerenciar sua loja.">
      <form noValidate onSubmit={submit} className="mt-[clamp(1rem,3dvh,2rem)] grid gap-[clamp(0.75rem,2dvh,1.25rem)] text-start lg:mt-8 lg:gap-5">
        {state.kind === 'anonymous' && state.expired && <p role="status" className="rounded-control bg-warning-surface px-4 py-3 text-body-sm text-warning">Sua sessão expirou. Entre novamente para continuar.</p>}
        <Input {...register('email')} label="E-mail" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required readOnly={busy} error={errors.email?.message} leading={<Mail className="size-4" />} className="min-h-13" />
        <Input
          {...register('password')}
          label="Senha" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required readOnly={busy} error={errors.password?.message}
          leading={<LockKeyhole className="size-4" />} className="min-h-13"
          trailing={(
            <IconButton label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShowPassword(!showPassword)}>
              <m.span key={String(showPassword)} aria-hidden="true" initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduceMotion ? 0 : 0.16 }}>
                {showPassword ? <EyeOff /> : <Eye />}
              </m.span>
            </IconButton>
          )}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <Controller control={control} name="remember" render={({ field }) => (
            <div className="-ms-2 flex min-h-11 items-center">
              <Checkbox id="admin-remember" ref={field.ref} checked={field.value} onBlur={field.onBlur} onCheckedChange={(value) => field.onChange(value === true)} disabled={busy} />
              <Label htmlFor="admin-remember" data-interactive="" className="flex min-h-11 items-center">Manter conectado</Label>
            </div>
          )} />
          <Link to="/admin/recuperar-senha" state={location.state} className="inline-flex min-h-11 items-center rounded-control text-label font-semibold text-interactive hover:underline">Esqueci minha senha</Link>
        </div>
        {errors.root?.message && <p role="alert" className="rounded-control bg-destructive-surface px-4 py-3 text-body-sm text-destructive-text">{errors.root.message}</p>}
        <Button type="submit" size="lg" loading={busy} className="min-h-13 w-full">{busy ? 'Entrando…' : 'Entrar'}{!busy && (
          <m.span
            aria-hidden="true"
            className="inline-flex"
            whileHover={reduceMotion ? undefined : { x: 3 }}
            whileTap={reduceMotion ? undefined : { x: 1 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
          >
            <ArrowRight />
          </m.span>
        )}</Button>
      </form>
    </AuthPanel>
  )
}
