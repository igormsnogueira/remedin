import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import type { PackageOption } from './packages'
import { useSelectedPackage } from './useSelectedPackage'

function option(key: string): PackageOption {
  return {
    key,
    title: `Embalagem ${key}`,
    price: 10,
    strength: null,
    milligrams: null,
    units: null,
    release: 'normal',
    perUnit: null,
    unitLabel: null,
    showPerUnit: false,
  }
}

const options = [option('a'), option('b'), option('c')]

function renderAt(url: string, list: PackageOption[] = options) {
  function wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  }

  return renderHook(
    () => ({ ...useSelectedPackage(list), search: useLocation().search }),
    { wrapper },
  )
}

describe('useSelectedPackage', () => {
  it('seleciona a primeira embalagem quando a URL não indica nenhuma', () => {
    const { result } = renderAt('/medicamentos/101000001')

    expect(result.current.selected?.key).toBe('a')
  })

  it('seleciona a embalagem indicada na URL', () => {
    const { result } = renderAt('/medicamentos/101000001?embalagem=b')

    expect(result.current.selected?.key).toBe('b')
  })

  it('volta para a primeira quando a embalagem da URL não existe mais', () => {
    const { result } = renderAt('/medicamentos/101000001?embalagem=antiga')

    expect(result.current.selected?.key).toBe('a')
  })

  it('grava a escolha na URL, preservando os outros parâmetros', () => {
    const { result } = renderAt('/medicamentos/101000001?uf=SC')

    act(() => result.current.select('c'))

    expect(result.current.selected?.key).toBe('c')
    expect(result.current.search).toBe('?uf=SC&embalagem=c')
  })

  it('não seleciona nada quando não há embalagens', () => {
    const { result } = renderAt('/medicamentos/101000001', [])

    expect(result.current.selected).toBeNull()
  })
})
