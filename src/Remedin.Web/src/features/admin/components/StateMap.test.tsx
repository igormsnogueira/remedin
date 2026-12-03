import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StateMap } from './StateMap'

describe('StateMap', () => {
  const states = [
    { key: 'SP', count: 12 },
    { key: 'RJ', count: 1 },
    { key: null, count: 3 },
  ]

  it('mostra os 27 estados, inclusive os sem acesso', () => {
    render(<StateMap states={states} />)

    expect(screen.getAllByRole('listitem')).toHaveLength(27)
    expect(screen.getByText('AC: 0 acessos')).toBeInTheDocument()
  })

  it('informa a quantidade de cada estado', () => {
    render(<StateMap states={states} />)

    expect(screen.getByText('SP: 12 acessos')).toBeInTheDocument()
    expect(screen.getByText('RJ: 1 acesso')).toBeInTheDocument()
  })

  it('pinta mais forte o estado com mais acessos', () => {
    render(<StateMap states={states} />)

    expect(screen.getByText('SP: 12 acessos').closest('li')).toHaveAttribute('data-level', '4')
    expect(screen.getByText('RJ: 1 acesso').closest('li')).toHaveAttribute('data-level', '1')
    expect(screen.getByText('AC: 0 acessos').closest('li')).toHaveAttribute('data-level', '0')
  })

  it('conta à parte os acessos sem estado identificado', () => {
    render(<StateMap states={states} />)

    expect(screen.getByText('3 acessos sem estado identificado')).toBeInTheDocument()
  })
})
