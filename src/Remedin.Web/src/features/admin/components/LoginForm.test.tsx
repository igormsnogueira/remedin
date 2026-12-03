import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api/client'

import { signIn } from '../api/adminApi'
import { LoginForm } from './LoginForm'

vi.mock('../api/adminApi', () => ({ signIn: vi.fn() }))

async function submit(username: string, password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Usuário'), username)
  await user.type(screen.getByLabelText('Senha'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('LoginForm', () => {
  it('entrega a sessão depois de entrar', async () => {
    const session = { token: 'token-do-painel', expiresAt: '2026-12-03T20:00:00.000Z' }
    vi.mocked(signIn).mockResolvedValue(session)
    const onSignedIn = vi.fn()
    render(<LoginForm onSignedIn={onSignedIn} />)

    await submit(' admin ', 'segredo')

    expect(signIn).toHaveBeenCalledWith('admin', 'segredo')
    expect(onSignedIn).toHaveBeenCalledWith(session)
  })

  it('avisa quando o usuário ou a senha estão errados', async () => {
    vi.mocked(signIn).mockRejectedValue(new ApiError(401, 'Não autorizado'))
    render(<LoginForm onSignedIn={vi.fn()} />)

    await submit('admin', 'errada')

    expect(await screen.findByRole('alert')).toHaveTextContent('Usuário ou senha incorretos.')
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled()
  })

  it('avisa quando há tentativas demais', async () => {
    vi.mocked(signIn).mockRejectedValue(new ApiError(429, 'Too many requests'))
    render(<LoginForm onSignedIn={vi.fn()} />)

    await submit('admin', 'errada')

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas seguidas')
  })

  it('mostra o aviso de sessão encerrada', () => {
    render(<LoginForm notice="Sua sessão terminou." onSignedIn={vi.fn()} />)

    expect(screen.getByText('Sua sessão terminou.')).toBeInTheDocument()
  })
})
