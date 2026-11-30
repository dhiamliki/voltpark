import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight, CalendarClock, FileWarning, Hourglass, Play, RotateCw, Zap } from 'lucide-react'
import { ApiError } from '../api/client'
import { voltpark, type Reservation, type Station } from '../api/voltpark'
import { chargerLabel, formatTime, shortName } from '../lib/format'
import { canStartReservation, nextReservation } from '../lib/reservations'
import { formatCountdown } from '../lib/simulation'
import { stationCounts } from '../lib/status'
import { useStartSession } from '../lib/useStartSession'
import { useCharge } from '../state/ChargeContext'
import { StartErrorBanner } from './sessionParts'
import { ErrorBanner, ICON_STROKE, type PillTone } from './ui'

const SOON_MS = 60 * 60_000

function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}

function Step({ icon, tone = 'accent', title, detail, actions, children }: {
  icon: ReactNode
  tone?: PillTone
  title: ReactNode
  detail?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="card next-step" aria-label="Prochaine étape">
      <span className={`next-step__icon tone-${tone}`} aria-hidden>
        {icon}
      </span>
      <div className="next-step__text">
        <p className="next-step__label">Prochaine étape</p>
        <p className="next-step__title">{title}</p>
        {detail && <p className="next-step__detail">{detail}</p>}
        {children}
      </div>
      {actions && <div className="next-step__actions">{actions}</div>}
    </section>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

/**
 * Carte "Prochaine etape" posee sur la carte, toujours une seule chose a faire :
 * charge en cours -> la suivre ; demarrage en attente -> reessayer ; reservation proche -> demarrer ;
 * facture en attente des mesures -> recalculer ; reservation plus tard -> compte a rebours ;
 * sinon -> trouver une borne : les bornes libres de la station choisie (memes chiffres que
 * sa bulle et sa fiche).
 */
export function NextStep({ selected }: { selected?: Station }) {
  const { current, live, reservations, invoices, stationOf, refresh } = useCharge()
  const { start, retry, busyKey, error } = useStartSession()
  const [invoiceError, setInvoiceError] = useState<ApiError | null>(null)
  const [recalculating, setRecalculating] = useState(false)
  const now = useNow()

  if (current?.status === 'ACTIVE') {
    const latest = live.latest
    return (
      <Step
        icon={<Zap size={22} strokeWidth={2} fill="currentColor" />}
        title="Suivez votre charge en direct"
        detail={latest ? 'Arrêtez-la quand vous voulez depuis Ma charge' : `${chargerLabel(current.chargerId)} · connexion aux mesures…`}
        actions={
          <Link to="/charge" className="link-button">
            Voir ma charge <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
          </Link>
        }
      />
    )
  }

  if (current?.status === 'PENDING_START') {
    return (
      <Step
        tone="warning"
        icon={<Hourglass size={20} strokeWidth={ICON_STROKE} />}
        title="Démarrage en attente"
        detail={`${chargerLabel(current.chargerId)} · ${shortName(stationOf(current.chargerId)?.name)} n’a pas répondu`}
        actions={
          <button type="button" className="btn btn--primary btn--small" onClick={() => retry(current)} disabled={busyKey !== null}>
            <RotateCw size={14} strokeWidth={ICON_STROKE} aria-hidden /> {busyKey ? 'Nouvel essai…' : 'Réessayer'}
          </button>
        }
      >
        <StartErrorBanner error={error} />
      </Step>
    )
  }

  const next = nextReservation(reservations, now)
  const pendingInvoice = invoices.find((i) => i.status === 'PENDING_ENERGY')

  if (next && canStartReservation(next, now)) {
    return <ReservationStep reservation={next} now={now} start={start} busyKey={busyKey} error={error} stationOf={stationOf} />
  }

  if (pendingInvoice) {
    const recalculate = async () => {
      if (pendingInvoice.id == null) return
      setRecalculating(true)
      setInvoiceError(null)
      try {
        await voltpark.recalculateInvoice(pendingInvoice.id)
        await refresh()
      } catch (e) {
        setInvoiceError(e instanceof ApiError ? e : new ApiError(0, String(e)))
      } finally {
        setRecalculating(false)
      }
    }
    return (
      <Step
        tone="warning"
        icon={<FileWarning size={20} strokeWidth={ICON_STROKE} />}
        title={`Facture n° ${pendingInvoice.id} en attente d’énergie`}
        detail="Le service de mesure était indisponible à l’arrêt"
        actions={
          <button type="button" className="btn btn--primary btn--small" onClick={recalculate} disabled={recalculating}>
            <RotateCw size={14} strokeWidth={ICON_STROKE} aria-hidden /> {recalculating ? 'Calcul…' : 'Recalculer'}
          </button>
        }
      >
        <ErrorBanner error={invoiceError} title="Le recalcul a échoué" />
      </Step>
    )
  }

  // une reservation dans moins d'une heure devient la prochaine etape ; plus tard, elle reste dans Reservations
  if (next && new Date(next.startTime ?? 0).getTime() - now < SOON_MS) {
    return <ReservationStep reservation={next} now={now} start={start} busyKey={busyKey} error={error} stationOf={stationOf} />
  }

  // aucune action en cours : trouver une borne (chiffres de la station choisie)
  const counts = stationCounts(selected)
  return (
    <Step
      icon={<Zap size={22} strokeWidth={2} fill="currentColor" />}
      title="Trouvez une borne disponible"
      detail={
        selected
          ? counts.available > 0
            ? `${plural(counts.available, 'borne libre')} · ${shortName(selected.name)}`
            : `Aucune borne libre · ${shortName(selected.name)}`
          : 'Touchez une épingle sur la carte'
      }
    />
  )
}

function ReservationStep({ reservation, now, start, busyKey, error, stationOf }: {
  reservation: Reservation
  now: number
  start: (chargerId: string, reservationId?: number) => Promise<unknown>
  busyKey: string | null
  error: ApiError | null
  stationOf: (chargerId?: string) => Station | undefined
}) {
  const startsIn = new Date(reservation.startTime ?? 0).getTime() - now
  const startable = canStartReservation(reservation, now)
  const station = shortName(stationOf(reservation.chargerId)?.name)
  return (
    <Step
      tone="info"
      icon={<CalendarClock size={20} strokeWidth={ICON_STROKE} />}
      title={`Réservation à ${formatTime(reservation.startTime)} · ${station || chargerLabel(reservation.chargerId)}`}
      detail={`${chargerLabel(reservation.chargerId)} · ${startsIn > 0 ? formatCountdown(startsIn) : 'créneau en cours'}${startable ? '' : ' · démarrage possible 15 min avant'}`}
      actions={
        startable ? (
          <button
            type="button"
            className="btn btn--primary btn--small"
            onClick={() => start(reservation.chargerId ?? '', reservation.id)}
            disabled={busyKey !== null}
          >
            <Play size={14} strokeWidth={ICON_STROKE} fill="currentColor" aria-hidden />
            {busyKey === `reservation-${reservation.id}` ? 'Démarrage…' : 'Démarrer'}
          </button>
        ) : (
          <Link to="/reservations" className="link-button">
            Mes réservations <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
          </Link>
        )
      }
    >
      <StartErrorBanner error={error} />
    </Step>
  )
}
