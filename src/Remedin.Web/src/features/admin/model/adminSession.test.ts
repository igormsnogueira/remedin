import { describe, expect, it } from 'vitest'

import { clearSession, loadSession, saveSession } from './adminSession'

const session = { token: 'token-do-painel', expiresAt: '2026-12-03T20:00:00.000Z' }
const beforeExpiry = Date.parse('2026-12-03T19:00:00.000Z')
const afterExpiry = Date.parse('2026-12-03T21:00:00.000Z')

describe('adminSession', () => {
  it('recupera a sessão salva enquanto não expira', () => {
    saveSession(session)

    expect(loadSession(beforeExpiry)).toEqual(session)
  })

  it('descarta a sessão expirada', () => {
    saveSession(session)

    expect(loadSession(afterExpiry)).toBeNull()
  })

  it('encerra a sessão ao sair', () => {
    saveSession(session)
    clearSession()

    expect(loadSession(beforeExpiry)).toBeNull()
  })

  it('ignora conteúdo inválido no armazenamento', () => {
    sessionStorage.setItem('remedin:admin-session', '{"token": 42}')

    expect(loadSession(beforeExpiry)).toBeNull()
  })
})
