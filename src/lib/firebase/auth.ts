import { FirebaseError } from 'firebase/app'
import { FirebaseConfigurationError } from '@/config/env'
import { getFirebaseClient } from './app'

export function getFirebaseAuth() {
  return getFirebaseClient().auth
}

const authMessages = {
  'auth/invalid-credential': 'E-mail ou senha inválidos.',
  'auth/invalid-email': 'Informe um e-mail válido.',
  'auth/user-not-found': 'E-mail ou senha inválidos.',
  'auth/wrong-password': 'E-mail ou senha inválidos.',
  'auth/user-disabled': 'Não foi possível entrar com essas credenciais.',
  'auth/invalid-api-key': 'A chave pública do Firebase está inválida. Confira a configuração do SDK Web.',
  'auth/network-request-failed': 'Não foi possível conectar à autenticação. Verifique a conexão e tente novamente.',
  'auth/too-many-requests': 'Muitas tentativas de acesso. Aguarde e tente novamente.',
  'auth/operation-not-allowed': 'O método de autenticação não está disponível.',
} as const

type AuthErrorCode = keyof typeof authMessages | 'auth/unexpected' | FirebaseConfigurationError['code']

export type FirebaseAuthError = { code: AuthErrorCode; message: string }

export function describeFirebaseAuthError(error: unknown): FirebaseAuthError {
  if (error instanceof FirebaseConfigurationError) return { code: error.code, message: error.message }

  if (error instanceof FirebaseError && Object.hasOwn(authMessages, error.code)) {
    const code = error.code as keyof typeof authMessages
    return { code, message: authMessages[code] }
  }

  return { code: 'auth/unexpected', message: 'Não foi possível concluir a autenticação. Tente novamente.' }
}
