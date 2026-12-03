import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'

type ApiStatus = typeof import('./apiStatus')
type Notice = typeof import('./WakeUpNotice')

describe('WakeUpNotice', () => {
  let status: ApiStatus
  let WakeUpNotice: Notice['WakeUpNotice']

  let showModal: Mock<(this: HTMLDialogElement) => void>
  let close: Mock<(this: HTMLDialogElement) => void>

  // O jsdom não implementa a abertura modal de <dialog>.
  beforeEach(async () => {
    showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    })

    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = close

    vi.useFakeTimers()
    vi.resetModules()
    status = await import('./apiStatus')
    WakeUpNotice = (await import('./WakeUpNotice')).WakeUpNotice
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('abre o aviso quando a primeira resposta demora e fecha depois de mostrar "Pronto!"', () => {
    render(<WakeUpNotice />)
    const done = status.trackRequest()

    act(() => vi.advanceTimersByTime(2500))

    expect(showModal).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Preparando os preços para você')).toBeInTheDocument()

    act(() => done(true))

    expect(screen.getByText('Pronto!')).toBeInTheDocument()
    expect(close).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(1600))

    expect(close).toHaveBeenCalledTimes(1)
    expect(status.getApiPhase()).toBe('awake')
  })

  it('conta o tempo desde o início da primeira consulta', () => {
    render(<WakeUpNotice />)
    status.trackRequest()

    act(() => vi.advanceTimersByTime(2500))
    act(() => vi.advanceTimersByTime(4500))

    expect(screen.getByText('7s')).toBeInTheDocument()
  })

  it('não aparece quando a API responde rápido', () => {
    render(<WakeUpNotice />)
    const done = status.trackRequest()

    act(() => {
      vi.advanceTimersByTime(800)
      done(true)
    })
    act(() => vi.advanceTimersByTime(5000))

    expect(showModal).not.toHaveBeenCalled()
  })

  it('não fecha com a tecla Esc enquanto o servidor liga', () => {
    const { container } = render(<WakeUpNotice />)
    status.trackRequest()
    act(() => vi.advanceTimersByTime(2500))

    const dialog = container.querySelector('dialog')
    const notCancelled = dialog ? fireEvent(dialog, new Event('cancel', { cancelable: true })) : true

    expect(notCancelled).toBe(false)
  })
})
