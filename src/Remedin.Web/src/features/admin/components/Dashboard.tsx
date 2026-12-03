import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { fetchPurposes } from '@/features/medicine-purposes/api/fetchPurposes'

import { ApiLoading } from '@/shared/api/ApiLoading'
import { ApiError } from '@/shared/api/client'
import { useQuery } from '@/shared/api/useQuery'
import { Button } from '@/shared/ui/Button/Button'
import { Notice } from '@/shared/ui/Notice/Notice'

import { fetchAccesses, fetchSummary } from '../api/adminApi'
import type { AccessSummary, AccessTotals } from '../api/adminApi'
import { deviceLabel, formatCount, sectionLabel } from '../model/labels'

import { AccessHistory } from './AccessHistory'
import { DailyChart } from './DailyChart'
import { StateMap } from './StateMap'

import styles from './Dashboard.module.css'

interface DashboardProps {
  token: string
  onSignOut: () => void
  onExpired: () => void
}

export function Dashboard({ token, onSignOut, onExpired }: DashboardProps) {
  const [refresh, setRefresh] = useState(0)
  const [historyPage, setHistoryPage] = useState(1)

  const summary = useQuery((signal) => fetchSummary(token, signal), [token, refresh])
  const history = useQuery(
    (signal) => fetchAccesses(token, historyPage, signal),
    [token, historyPage, refresh],
  )

  // Nomes das finalidades para o histórico. Sem eles, a linha mostra só o código.
  const purposes = useQuery(fetchPurposes, [])
  const purposeList = purposes.status === 'success' ? purposes.data : null
  const purposeNames = useMemo(
    () => new Map((purposeList ?? []).map((item): [string, string] => [item.code, item.label])),
    [purposeList],
  )

  const expired = [summary, history].some(
    (result) => result.status === 'error' && result.error instanceof ApiError && result.error.status === 401,
  )

  useEffect(() => {
    if (expired) {
      onExpired()
    }
  }, [expired, onExpired])

  return (
    <div className={styles.dashboard}>
      <header className={styles.top}>
        <div>
          <h1 className={styles.title}>Painel de acessos</h1>
          <p className={styles.subtitle}>Últimos 30 dias, no horário de Brasília.</p>
        </div>

        <div className={styles.actions}>
          <Button type="button" onClick={() => setRefresh((value) => value + 1)}>
            Atualizar
          </Button>
          <Button type="button" onClick={onSignOut}>
            Sair
          </Button>
        </div>
      </header>

      {summary.status === 'error' && !expired && (
        <Notice tone="warning">Não foi possível carregar o resumo agora.</Notice>
      )}

      {summary.status === 'loading' && <ApiLoading label="Carregando o resumo" shape="grid" />}

      {summary.status === 'success' && <Summary data={summary.data} />}

      <section className={styles.card} aria-labelledby="history-title">
        <h2 className={styles.cardTitle} id="history-title">
          Histórico
        </h2>

        {history.status === 'loading' && <ApiLoading label="Carregando o histórico" shape="rows" />}

        {history.status === 'error' && !expired && (
          <Notice tone="warning">Não foi possível carregar o histórico agora.</Notice>
        )}

        {history.status === 'success' && (
          <AccessHistory
            history={history.data}
            purposeNames={purposeNames}
            busy={history.stale}
            onPageChange={setHistoryPage}
          />
        )}
      </section>
    </div>
  )
}

function Summary({ data }: { data: AccessSummary }) {
  return (
    <>
      <ul className={styles.stats}>
        <StatCard label="Hoje" totals={data.today} />
        <StatCard label="Últimos 7 dias" totals={data.lastSevenDays} />
        <StatCard label="Últimos 30 dias" totals={data.lastThirtyDays} />
      </ul>

      <section className={styles.card} aria-label="Acessos por dia">
        <DailyChart days={data.daily} />
      </section>

      <div className={styles.grid}>
        <section className={styles.card} aria-label="Acessos por estado">
          <StateMap states={data.states} />
        </section>

        <section className={styles.card} aria-labelledby="devices-title">
          <h2 className={styles.cardTitle} id="devices-title">
            Aparelhos
          </h2>
          <Ranking
            items={data.devices.map((item) => ({ label: deviceLabel(item.key), value: item.count }))}
            empty="Nenhum acesso nos últimos 30 dias."
          />

          <h2 className={styles.cardTitle}>Páginas mais vistas</h2>
          <Ranking
            items={data.sections.map((item) => ({ label: sectionLabel(item.key), value: item.count }))}
            empty="Nenhum acesso nos últimos 30 dias."
          />
        </section>

        <section className={styles.card} aria-labelledby="medicines-title">
          <h2 className={styles.cardTitle} id="medicines-title">
            Remédios mais vistos
          </h2>
          <Ranking
            items={data.medicines.map((item) => ({
              label: item.name,
              value: item.views,
              href: `/medicamento/${item.registrationNumber}`,
            }))}
            empty="Nenhuma ficha aberta nos últimos 30 dias."
          />
        </section>
      </div>
    </>
  )
}

function StatCard({ label, totals }: { label: string; totals: AccessTotals }) {
  return (
    <li className={styles.stat}>
      <span className={styles.statLabel}>{label}</span>
      <span className={`${styles.statValue} numeric`}>{formatCount(totals.sessions)}</span>
      <span className={styles.statDetail}>
        {totals.sessions === 1 ? 'acesso' : 'acessos'}, com {formatCount(totals.views)}{' '}
        {totals.views === 1 ? 'página vista' : 'páginas vistas'}
      </span>
    </li>
  )
}

interface RankingItem {
  label: string
  value: number
  href?: string
}

function Ranking({ items, empty }: { items: RankingItem[]; empty: string }) {
  if (items.length === 0) {
    return <p className={styles.empty}>{empty}</p>
  }

  const max = Math.max(...items.map((item) => item.value))

  return (
    <ol className={styles.ranking}>
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} className={styles.rankingItem}>
          <span className={styles.rankingLabel}>
            {item.href ? <Link to={item.href}>{item.label}</Link> : item.label}
          </span>
          <span className={`${styles.rankingValue} numeric`}>{formatCount(item.value)}</span>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.fill} style={{ inlineSize: `${(item.value / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  )
}
