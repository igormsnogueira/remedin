import { Link } from 'react-router-dom'

import type { PagedResults } from '@/shared/api/types'
import { Pagination } from '@/shared/ui/Pagination/Pagination'

import type { AccessEntry } from '../api/adminApi'
import { deviceLabel, formatDateTime, pageLabel } from '../model/labels'

import styles from './AccessHistory.module.css'

// A busca é registrada sem o termo, então não há para onde levar.
const UNLINKED = new Set(['/busca', '/outra'])

interface AccessHistoryProps {
  history: PagedResults<AccessEntry>
  purposeNames: ReadonlyMap<string, string>
  busy: boolean
  onPageChange: (page: number) => void
}

export function AccessHistory({ history, purposeNames, busy, onPageChange }: AccessHistoryProps) {
  if (history.items.length === 0) {
    return <p className={styles.empty}>Nenhum acesso registrado ainda.</p>
  }

  return (
    <>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <caption className="visually-hidden">Histórico de acessos, do mais recente ao mais antigo</caption>
          <thead>
            <tr>
              <th scope="col">Data e hora</th>
              <th scope="col">Página</th>
              <th scope="col">Estado</th>
              <th scope="col">Aparelho</th>
            </tr>
          </thead>
          <tbody>
            {history.items.map((entry, index) => (
              <tr key={`${entry.occurredAt}-${index}`}>
                <td className="numeric">{formatDateTime(entry.occurredAt)}</td>
                <td>
                  {UNLINKED.has(entry.page) ? (
                    pageLabel(entry.page, entry.medicineName, purposeNames)
                  ) : (
                    <Link to={entry.page}>{pageLabel(entry.page, entry.medicineName, purposeNames)}</Link>
                  )}
                </td>
                <td>{entry.state ?? 'Não identificado'}</td>
                <td>{deviceLabel(entry.device)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={history} onChange={onPageChange} busy={busy} />
    </>
  )
}
