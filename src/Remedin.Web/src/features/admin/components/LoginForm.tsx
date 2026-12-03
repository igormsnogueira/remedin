import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button/Button'
import { TextField } from '@/shared/ui/Field/TextField'
import { Notice } from '@/shared/ui/Notice/Notice'

import { signIn } from '../api/adminApi'
import type { AdminSession } from '../api/adminApi'

import styles from './LoginForm.module.css'

interface LoginFormProps {
  notice?: string | null
  onSignedIn: (session: AdminSession) => void
}

export function LoginForm({ notice = null, onSignedIn }: LoginFormProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSending(true)
    setError(null)

    try {
      onSignedIn(await signIn(username.trim(), password))
    } catch (reason) {
      setError(messageFor(reason))
      setSending(false)
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="login-title">
      <h1 className={styles.title} id="login-title">
        Painel
      </h1>
      <p className={styles.intro}>Acesso restrito à administração do Remedin.</p>

      {notice && <Notice>{notice}</Notice>}

      <form className={styles.form} onSubmit={handleSubmit}>
        <TextField
          label="Usuário"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />

        <TextField
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        {error && <Notice tone="danger">{error}</Notice>}

        <Button type="submit" variant="primary" disabled={sending}>
          {sending ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>
    </section>
  )
}

function messageFor(reason: unknown): string {
  if (reason instanceof ApiError && reason.status === 401) {
    return 'Usuário ou senha incorretos.'
  }

  if (reason instanceof ApiError && reason.status === 429) {
    return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.'
  }

  return 'Não foi possível entrar agora. Tente de novo em instantes.'
}
