import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type ApiStatus = typeof import('./apiStatus')

describe('apiStatus', () => {
  let status: ApiStatus

  // A fase é global por visita; cada teste começa com o módulo recém-carregado.
  beforeEach(async () => {
    vi.useFakeTimers()
    vi.resetModules()
    status = await import('./apiStatus')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('não mostra aviso quando a primeira resposta é rápida', () => {
    const done = status.trackRequest()

    vi.advanceTimersByTime(1000)
    done(true)

    expect(status.getApiPhase()).toBe('awake')
  })

  it('indica que o servidor está ligando quando a resposta demora', () => {
    const startedAt = Date.now()
    status.trackRequest()

    vi.advanceTimersByTime(2500)

    expect(status.getApiPhase()).toBe('waking')
    expect(status.getWakingSince()).toBe(startedAt)
  })

  it('passa por "pronto" antes de esconder o aviso', () => {
    const done = status.trackRequest()

    vi.advanceTimersByTime(2500)
    done(true)
    expect(status.getApiPhase()).toBe('woke')

    status.settleApiPhase()
    expect(status.getApiPhase()).toBe('awake')
  })

  it('não considera o servidor ativo quando a requisição falha na rede', () => {
    const done = status.trackRequest()

    done(false)
    vi.advanceTimersByTime(5000)

    expect(status.getApiPhase()).toBe('idle')
  })

  it('mantém o aviso quando a requisição lenta falha', () => {
    const done = status.trackRequest()

    vi.advanceTimersByTime(2500)
    done(false)

    expect(status.getApiPhase()).toBe('waking')
  })

  it('não volta a mostrar o aviso depois que o servidor respondeu', () => {
    status.trackRequest()(true)

    status.trackRequest()
    vi.advanceTimersByTime(10_000)

    expect(status.getApiPhase()).toBe('awake')
  })

  it('avisa os inscritos a cada mudança de fase', () => {
    const listener = vi.fn()
    status.subscribeApiPhase(listener)

    const done = status.trackRequest()
    vi.advanceTimersByTime(2500)
    done(true)
    status.settleApiPhase()

    expect(listener).toHaveBeenCalledTimes(3)
  })
})
