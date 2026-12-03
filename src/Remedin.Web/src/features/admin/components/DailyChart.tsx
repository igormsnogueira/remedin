import type { DailyAccess } from '../api/adminApi'
import { formatCount, formatDay } from '../model/labels'

import styles from './DailyChart.module.css'

// Uma data por semana e a de hoje.
const LABELED = new Set([0, 7, 14, 21])

// Barras e datas em HTML, e não em SVG, para o texto manter o tamanho em qualquer largura de tela.
export function DailyChart({ days }: { days: DailyAccess[] }) {
  const max = Math.max(1, ...days.map((day) => day.sessions))
  const last = days.length - 1

  return (
    <figure className={styles.chart}>
      <figcaption className={styles.caption}>Acessos por dia</figcaption>

      <div className={styles.plot} aria-hidden="true">
        {days.map((day, index) => (
          <span
            key={day.date}
            className={index === last ? styles.today : day.sessions === 0 ? styles.empty : styles.bar}
            style={{ blockSize: `${(day.sessions / max) * 100}%` }}
            title={`${formatDay(day.date)}: ${formatCount(day.sessions)} ${day.sessions === 1 ? 'acesso' : 'acessos'}`}
          />
        ))}
      </div>

      <div className={styles.axis} aria-hidden="true">
        {days.map((day, index) =>
          LABELED.has(index) || index === last ? (
            <span
              key={day.date}
              className={styles.label}
              data-edge={index === 0 ? 'start' : index === last ? 'end' : undefined}
              style={{ gridColumn: index + 1 }}
            >
              {formatDay(day.date)}
            </span>
          ) : null,
        )}
      </div>

      <table className="visually-hidden">
        <caption>Acessos por dia nos últimos 30 dias</caption>
        <thead>
          <tr>
            <th scope="col">Dia</th>
            <th scope="col">Acessos</th>
            <th scope="col">Páginas vistas</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <td>{formatDay(day.date)}</td>
              <td>{day.sessions}</td>
              <td>{day.views}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
