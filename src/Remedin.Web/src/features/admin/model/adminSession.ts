import type { AdminSession } from '../api/adminApi'

// Só na aba atual: fechar a aba encerra a sessão do painel.
const STORAGE_KEY = 'remedin:admin-session'

export function loadSession(now: number = Date.now()): AdminSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    const session: unknown = raw ? JSON.parse(raw) : null

    if (!isSession(session) || Date.parse(session.expiresAt) <= now) {
      return null
    }

    return session
  } catch {
    return null
  }
}

export function saveSession(session: AdminSession): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Armazenamento bloqueado: a sessão vale até recarregar a página.
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nada a limpar.
  }
}

function isSession(value: unknown): value is AdminSession {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const item = value as Record<string, unknown>
  return typeof item.token === 'string' && typeof item.expiresAt === 'string'
}
