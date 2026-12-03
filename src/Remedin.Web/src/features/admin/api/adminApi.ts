import { get, post, query } from '@/shared/api/client'
import type { PagedResults } from '@/shared/api/types'

export interface AdminSession {
  token: string
  expiresAt: string
}

export interface AccessTotals {
  views: number
  sessions: number
}

export interface DailyAccess {
  date: string
  views: number
  sessions: number
}

export interface AccessCount {
  key: string | null
  count: number
}

export interface MedicineAccess {
  registrationNumber: string
  name: string
  views: number
}

export interface AccessSummary {
  today: AccessTotals
  lastSevenDays: AccessTotals
  lastThirtyDays: AccessTotals
  daily: DailyAccess[]
  states: AccessCount[]
  devices: AccessCount[]
  sections: AccessCount[]
  medicines: MedicineAccess[]
}

export interface AccessEntry {
  occurredAt: string
  page: string
  state: string | null
  device: string
  medicineName: string | null
}

export function signIn(username: string, password: string): Promise<AdminSession> {
  return post<AdminSession>('/admin/login', { username, password })
}

export function fetchSummary(token: string, signal: AbortSignal): Promise<AccessSummary> {
  return get<AccessSummary>('/admin/resumo', signal, token)
}

export function fetchAccesses(
  token: string,
  page: number,
  signal: AbortSignal,
): Promise<PagedResults<AccessEntry>> {
  return get<PagedResults<AccessEntry>>(`/admin/acessos${query({ pagina: page })}`, signal, token)
}
