import { z } from 'zod'
import { describeFirebaseAuthError } from '@/lib/firebase'

export const recoverySchema = z.object({
  email: z.string().trim().min(1, 'Informe seu e-mail.').pipe(z.email('Informe um e-mail válido.')),
})

export const loginSchema = recoverySchema.extend({
  password: z.string().min(1, 'Informe sua senha.'),
  remember: z.boolean(),
})

export function authMessage(error: unknown) {
  const { code, message } = describeFirebaseAuthError(error)
  if (code === 'auth/user-disabled') return 'E-mail ou senha inválidos.'
  if (code === 'firebase/configuration' || code === 'auth/invalid-api-key' || code === 'auth/operation-not-allowed') {
    return 'Serviço temporariamente indisponível. Tente novamente mais tarde.'
  }
  return message
}
