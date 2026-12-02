import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { SearchForm } from './SearchForm'

// O seletor de estado tem testes próprios e depende da API.
vi.mock('@/features/state-selection/components/StateSelect', () => ({
  StateSelect: () => null,
}))

function pointer(fine: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: fine && query === '(pointer: fine)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

describe('SearchForm', () => {
  it('envia o termo sem espaços nas pontas', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchForm initialTerm="" onSearch={onSearch} />)

    await user.type(screen.getByLabelText('Remédio, substância ou sintoma'), '  dipirona  ')
    await user.click(screen.getByRole('button', { name: 'Consultar' }))

    expect(onSearch).toHaveBeenCalledWith('dipirona')
  })

  it('envia com Enter', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchForm initialTerm="" onSearch={onSearch} />)

    await user.type(screen.getByLabelText('Remédio, substância ou sintoma'), 'losartana{Enter}')

    expect(onSearch).toHaveBeenCalledWith('losartana')
  })

  it('começa preenchido com o termo atual', () => {
    render(<SearchForm initialTerm="colesterol" onSearch={vi.fn()} />)

    expect(screen.getByLabelText('Remédio, substância ou sintoma')).toHaveValue('colesterol')
  })

  it('foca o campo em computadores com mouse', () => {
    pointer(true)

    render(<SearchForm initialTerm="" onSearch={vi.fn()} />)

    expect(screen.getByLabelText('Remédio, substância ou sintoma')).toHaveFocus()
  })

  it('não foca o campo em telas de toque, para não abrir o teclado', () => {
    pointer(false)

    render(<SearchForm initialTerm="" onSearch={vi.fn()} />)

    expect(screen.getByLabelText('Remédio, substância ou sintoma')).not.toHaveFocus()
  })

  it('mantém o rótulo acessível quando ele fica oculto', () => {
    render(<SearchForm initialTerm="" onSearch={vi.fn()} hideLabel />)

    expect(screen.getByRole('textbox', { name: 'Remédio, substância ou sintoma' })).toBeInTheDocument()
  })
})
