import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { LogoMark } from '@/shared/ui/Logo/Logo'

import { getApiPhase, getWakingSince, settleApiPhase, subscribeApiPhase } from './apiStatus'

import styles from './WakeUpNotice.module.css'

const READY_FOR_MS = 1600

// Enquanto o servidor liga, nenhuma consulta responde. O aviso fica no centro e bloqueia a
// página para que ninguém clique em algo que ainda não funciona.
export function WakeUpNotice() {
  const phase = useSyncExternalStore(subscribeApiPhase, getApiPhase, () => 'idle' as const)
  const seconds = useSecondsSince(phase === 'waking' ? getWakingSince() : null)
  const dialog = useRef<HTMLDialogElement>(null)

  const visible = phase === 'waking' || phase === 'woke'

  // showModal deixa o resto da página inerte e mantém o foco dentro do aviso.
  useEffect(() => {
    const element = dialog.current

    if (!element) {
      return
    }

    if (visible && !element.open) {
      element.showModal()
    } else if (!visible && element.open) {
      element.close()
    }
  }, [visible])

  useEffect(() => {
    if (phase !== 'woke') {
      return
    }

    const timer = window.setTimeout(settleApiPhase, READY_FOR_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="wake-up-title"
      data-ready={phase === 'woke'}
      onCancel={(event) => event.preventDefault()}
    >
      {visible && (
        <div className={styles.notice}>
          <span className={styles.mark} aria-hidden="true">
            <LogoMark size={40} />
          </span>

          <p className={styles.title} id="wake-up-title" aria-live="polite">
            {phase === 'woke' ? 'Pronto!' : 'Preparando os preços para você'}
          </p>

          <p className={styles.text}>
            {phase === 'woke'
              ? 'Daqui em diante, as consultas são rápidas.'
              : 'A primeira consulta pode levar até um minuto. Depois disso, tudo fica rápido.'}
          </p>

          <div className={styles.progress} aria-hidden="true">
            <span className={styles.bar} />
          </div>

          <span className={`${styles.seconds} numeric`} aria-hidden="true">
            {phase === 'waking' && `${seconds}s`}
          </span>
        </div>
      )}
    </dialog>
  )
}

function useSecondsSince(since: number | null): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (since === null) {
      return
    }

    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [since])

  return since === null ? 0 : Math.max(0, Math.round((now - since) / 1000))
}
