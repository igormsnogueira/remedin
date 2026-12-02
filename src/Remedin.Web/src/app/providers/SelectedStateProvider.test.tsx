import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchLocation } from '@/features/state-selection/api/fetchLocation'

import { SelectedStateProvider } from './SelectedStateProvider'
import { useSelectedState } from './useSelectedState'

vi.mock('@/features/state-selection/api/fetchLocation', () => ({
  fetchLocation: vi.fn(),
}))

const detect = vi.mocked(fetchLocation)

function renderSelectedState() {
  return renderHook(() => useSelectedState(), { wrapper: SelectedStateProvider })
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('SelectedStateProvider', () => {
  beforeEach(() => {
    detect.mockResolvedValue({ state: null })
  })

  it('usa SP enquanto o estado não é conhecido', () => {
    detect.mockReturnValue(new Promise<never>(() => {}))

    const { result } = renderSelectedState()

    expect(result.current).toMatchObject({ state: 'SP', origin: 'default' })
  })

  it('adota o estado detectado pela conexão e o guarda para a próxima visita', async () => {
    detect.mockResolvedValue({ state: 'SC' })

    const { result } = renderSelectedState()

    await waitFor(() => expect(result.current).toMatchObject({ state: 'SC', origin: 'detected' }))
    expect(localStorage.getItem('remedin:state-detected')).toBe('SC')
  })

  it('mantém SP quando a conexão não indica um estado', async () => {
    const { result } = renderSelectedState()

    await act(async () => {})

    expect(detect).toHaveBeenCalled()
    expect(result.current).toMatchObject({ state: 'SP', origin: 'default' })
  })

  it('mantém SP quando a detecção falha', async () => {
    detect.mockRejectedValue(new Error('Falha de rede'))

    const { result } = renderSelectedState()

    await act(async () => {})

    expect(result.current).toMatchObject({ state: 'SP', origin: 'default' })
  })

  it('usa o estado detectado na visita anterior desde o início', () => {
    localStorage.setItem('remedin:state-detected', 'RJ')
    detect.mockReturnValue(new Promise<never>(() => {}))

    const { result } = renderSelectedState()

    expect(result.current).toMatchObject({ state: 'RJ', origin: 'detected' })
  })

  it('não consulta a conexão quando o usuário já escolheu um estado', () => {
    localStorage.setItem('remedin:state', 'MG')

    const { result } = renderSelectedState()

    expect(result.current).toMatchObject({ state: 'MG', origin: 'manual' })
    expect(detect).not.toHaveBeenCalled()
  })

  it('guarda a escolha manual, que prevalece sobre a detecção', async () => {
    const detection = deferred<{ state: string | null }>()
    detect.mockReturnValue(detection.promise)

    const { result } = renderSelectedState()

    act(() => result.current.setState('PR'))
    await act(async () => detection.resolve({ state: 'SC' }))

    expect(result.current).toMatchObject({ state: 'PR', origin: 'manual' })
    expect(localStorage.getItem('remedin:state')).toBe('PR')
  })

  it('exige o provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => renderHook(() => useSelectedState())).toThrow(
      'useSelectedState precisa estar dentro de SelectedStateProvider.',
    )
  })
})
