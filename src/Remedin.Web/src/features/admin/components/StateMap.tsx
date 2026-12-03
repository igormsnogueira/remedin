import type { AccessCount } from '../api/adminApi'
import { formatCount } from '../model/labels'

import styles from './StateMap.module.css'

// Posição aproximada de cada estado no mapa, em colunas e linhas.
const TILES: [state: string, column: number, row: number][] = [
  ['RR', 3, 1], ['AP', 5, 1],
  ['AM', 2, 2], ['PA', 4, 2], ['MA', 5, 2], ['CE', 6, 2], ['RN', 7, 2],
  ['AC', 1, 3], ['RO', 2, 3], ['MT', 3, 3], ['TO', 4, 3], ['PI', 5, 3], ['PE', 6, 3], ['PB', 7, 3],
  ['MS', 2, 4], ['GO', 3, 4], ['DF', 4, 4], ['BA', 5, 4], ['AL', 6, 4],
  ['SP', 3, 5], ['MG', 4, 5], ['ES', 5, 5], ['SE', 6, 5],
  ['PR', 3, 6], ['RJ', 4, 6],
  ['SC', 3, 7],
  ['RS', 3, 8],
]

export function StateMap({ states }: { states: AccessCount[] }) {
  const counts = new Map(states.map((item) => [item.key, item.count]))
  const max = Math.max(1, ...states.filter((item) => item.key !== null).map((item) => item.count))
  const unknown = counts.get(null) ?? 0

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>Acessos por estado</figcaption>

      <ul className={styles.map}>
        {TILES.map(([state, column, row]) => {
          const count = counts.get(state) ?? 0
          const level = count === 0 ? 0 : Math.ceil((count / max) * 4)

          return (
            <li
              key={state}
              className={styles.tile}
              data-level={level}
              style={{ gridColumn: column, gridRow: row }}
              title={`${state}: ${formatCount(count)}`}
            >
              <span className="visually-hidden">
                {state}: {formatCount(count)} {count === 1 ? 'acesso' : 'acessos'}
              </span>
              <span className={styles.state} aria-hidden="true">
                {state}
              </span>
              <span className={styles.count} aria-hidden="true">
                {count > 0 ? formatCount(count) : ''}
              </span>
            </li>
          )
        })}
      </ul>

      {unknown > 0 && (
        <p className={styles.note}>
          {formatCount(unknown)} {unknown === 1 ? 'acesso' : 'acessos'} sem estado identificado
        </p>
      )}
    </figure>
  )
}
