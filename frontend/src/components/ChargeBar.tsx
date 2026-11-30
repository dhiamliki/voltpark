import { Link, useLocation } from 'react-router'
import { ArrowRight, Hourglass, RotateCw, Zap } from 'lucide-react'
import { formatKw, shortName } from '../lib/format'
import { useStartSession } from '../lib/useStartSession'
import { useCharge } from '../state/ChargeContext'
import { ICON_STROKE } from './ui'

/**
 * Bandeau vert sous la barre du haut tant qu'une charge est en cours (orange si le demarrage
 * est en attente) : il ouvre Ma charge. Masque sur Ma charge, qui affiche deja tout.
 */
export function ChargeBar() {
  const { current, live, stationOf } = useCharge()
  const { pathname } = useLocation()
  const { retry, busy } = useStartSession()
  if (!current || pathname.startsWith('/charge')) return null

  const station = shortName(stationOf(current.chargerId)?.name) || current.chargerId

  if (current.status === 'PENDING_START') {
    return (
      <div className="charge-bar charge-bar--pending" role="status">
        <Link to="/charge" className="charge-bar__link">
          <span className="charge-bar__icon">
            <Hourglass size={18} strokeWidth={ICON_STROKE} aria-hidden />
          </span>
          <span className="charge-bar__text">
            <span>Démarrage en attente</span>
            <span>
              <span className="charge-bar__sep">· </span>
              {station}
            </span>
          </span>
        </Link>
        <button type="button" className="btn btn--outline btn--small" onClick={() => retry(current)} disabled={busy}>
          <RotateCw size={14} strokeWidth={ICON_STROKE} aria-hidden /> {busy ? 'Nouvel essai…' : 'Réessayer'}
        </button>
      </div>
    )
  }

  const latest = live.latest
  return (
    <div className="charge-bar" role="status">
      <Link to="/charge" className="charge-bar__link" aria-label={`Charge en cours à ${station} : voir ma charge`}>
        <span className="charge-bar__icon" aria-hidden>
          <Zap size={18} strokeWidth={2} fill="currentColor" />
        </span>
        <span className="charge-bar__text">
          <span>Charge en cours</span>
          <span>
            <span className="charge-bar__sep">· </span>
            {station}
            {latest && (
              <>
                {' '}
                · {latest.socPercent ?? '—'} % · {formatKw(latest.powerKw)} kW
              </>
            )}
          </span>
        </span>
        <span className="charge-bar__open">
          Voir ma charge <ArrowRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
        </span>
      </Link>
    </div>
  )
}
