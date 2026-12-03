const SECTIONS: Record<string, string> = {
  '/': 'Página inicial',
  '/busca': 'Resultados de busca',
  '/medicamento/:registro': 'Fichas de medicamento',
  '/finalidades': 'Lista de finalidades',
  '/finalidades/:codigo': 'Medicamentos por finalidade',
  '/favoritos': 'Favoritos',
  '/outra': 'Outras páginas',
}

const DEVICES: Record<string, string> = {
  mobile: 'Celular',
  desktop: 'Computador',
}

export function sectionLabel(section: string | null): string {
  return (section && SECTIONS[section]) || 'Outras páginas'
}

export function deviceLabel(device: string | null): string {
  return (device && DEVICES[device]) || 'Não identificado'
}

export function pageLabel(
  page: string,
  medicineName: string | null,
  purposeNames: ReadonlyMap<string, string> = new Map(),
): string {
  if (page.startsWith('/medicamento/')) {
    return medicineName ?? 'Ficha de medicamento'
  }

  if (page.startsWith('/finalidades/')) {
    const code = page.slice('/finalidades/'.length)
    return purposeNames.get(code) ?? `Finalidade ${code}`
  }

  return sectionLabel(page)
}

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const shortDate = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
})

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}

// As datas do resumo já vêm no dia de Brasília, no formato yyyy-mm-dd.
export function formatDay(date: string): string {
  return shortDate.format(new Date(`${date}T00:00:00Z`))
}

export function formatCount(value: number): string {
  return value.toLocaleString('pt-BR')
}
