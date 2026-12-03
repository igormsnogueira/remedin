import { trackRequest } from './apiStatus'

const baseUrl = import.meta.env.VITE_API_URL

if (!baseUrl) {
  throw new Error('VITE_API_URL não configurada. Copie .env.example para .env.')
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }

  get isNotFound(): boolean {
    return this.status === 404
  }
}

interface ErrorBody {
  erro?: string
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
  token?: string
}

export function get<T>(path: string, signal?: AbortSignal, token?: string): Promise<T> {
  return request<T>(path, { signal, token })
}

export function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  return request<T>(path, { method: 'POST', body, signal })
}

// Envio sem resposta, usado no registro de acessos. Não entra no aviso de servidor
// iniciando e uma falha não afeta a navegação.
export function send(path: string, body: unknown): void {
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {})
}

async function request<T>(
  path: string,
  { method = 'GET', body, signal, token }: RequestOptions,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const done = trackRequest()
  let response: Response

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    done(false)
    throw error
  }

  done(true)

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response))
  }

  return (await response.json()) as T
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as ErrorBody
    return body.erro ?? `A requisição falhou com status ${response.status}.`
  } catch {
    return `A requisição falhou com status ${response.status}.`
  }
}

export function wakeUpApi(): void {
  const done = trackRequest()

  fetch(`${baseUrl}/health`, { cache: 'no-store' }).then(
    () => done(true),
    () => done(false),
  )
}

export function query(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== '',
  )

  if (entries.length === 0) {
    return ''
  }

  const search = new URLSearchParams(entries.map(([key, value]) => [key, String(value)]))

  return `?${search.toString()}`
}
