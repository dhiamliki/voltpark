import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Square, Timer, Zap } from 'lucide-react'
import { ApiError } from '../api/client'
import { voltpark, type Session } from '../api/voltpark'
import { connectorName, powerLabel } from '../lib/chargers'
import { chargerLabel, formatDuration, formatKw, formatKwh, formatMoney, shortName } from '../lib/format'
import { SIMULATION_FACTOR, SIMULATION_HINT, simulatedSeconds } from '../lib/simulation'
import { useMediaQuery } from '../lib/useMediaQuery'
import { useCharge } from '../state/ChargeContext'
import { ConfirmDialog } from './ConfirmDialog'
import { PowerChart } from './PowerChart'
import { ProgressRing } from './ProgressRing'
import { ErrorBanner, ICON_STROKE, Pill } from './ui'

function useRealElapsed(startedAt?: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return startedAt ? Math.max(0, (now - new Date(startedAt).getTime()) / 1000) : 0
}

/** Pastille "Simulation x60" avec une info-bulle (survol et focus clavier). */
export function SimulationChip() {
  return (
    <span className="sim-chip" tabIndex={0} aria-describedby="sim-tooltip">
      <Pill tone="neutral" icon={<Timer size={13} strokeWidth={2} aria-hidden />}>
        Simulation ×{SIMULATION_FACTOR}
      </Pill>
      <span id="sim-tooltip" role="tooltip" className="sim-chip__tooltip">
        {SIMULATION_HINT}
      </span>
    </span>
  )
}

/**
 * Ma charge : en-tete "station · Borne N · CCS 50 kW" avec les pastilles Live et Simulation,
 * anneau de batterie, puissance, energie et duree (en temps simule, pour qu'elles concordent),
 * courbe de puissance, puis "Arreter la charge" (avec confirmation) et le recapitulatif.
 */
export function LiveSessionPanel({ session }: { session: Session }) {
  const navigate = useNavigate()
  const { live, stationOf, refresh } = useCharge()
  const { state, latest, points, times } = live
  const realElapsed = useRealElapsed(session.startedAt)
  const [confirming, setConfirming] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const station = stationOf(session.chargerId)
  const compact = !useMediaQuery('(min-width: 1024px)')
  const charger = station?.chargers?.find((c) => c.id === session.chargerId)

  const minutes = latest?.estimatedMinutesRemaining
  const ringLabel = minutes == null || minutes < 0 ? 'estimation…' : minutes === 0 ? 'chargée' : `~ ${minutes} min`

  async function stop() {
    if (!session.id) return
    setStopping(true)
    setError(null)
    try {
      await voltpark.stopSession(session.id)
      await refresh()
      navigate(`/charge/terminee/${session.id}`)
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, String(e)))
      setStopping(false)
      setConfirming(false)
    }
  }

  return (
    <section className="card live" aria-label="Charge en cours">
      <header className="live__header">
        <Zap size={20} strokeWidth={2} fill="currentColor" className="live__bolt" aria-hidden />
        <h2 className="live__title">
          <span>{station ? shortName(station.name) : 'Charge en cours'}</span>
          <span className="live__meta">
            {' '}
            · {chargerLabel(session.chargerId)}
            {charger && ` · ${connectorName(charger)} ${powerLabel(charger.maxPowerKw)}`}
          </span>
        </h2>
        <span className="live__chips">
          {state === 'live' && (
            <Pill tone="accent" dot>
              Live
            </Pill>
          )}
          {(state === 'waiting' || state === 'connecting') && <Pill tone="warning" icon={<Timer size={13} strokeWidth={2} aria-hidden />}>En attente des mesures</Pill>}
          {state === 'ended' && <Pill tone="neutral">Terminée</Pill>}
          <SimulationChip />
        </span>
      </header>

      <ErrorBanner error={error} title="L’arrêt a échoué" />

      <div className="live__main">
        <ProgressRing percent={latest?.socPercent ?? null} label={latest ? ringLabel : 'connexion…'} size={compact ? 132 : 168} stroke={compact ? 12 : 14} />
        <dl className="live__stats">
          <div>
            <dt>Puissance</dt>
            <dd>
              {formatKw(latest?.powerKw)} <span className="unit">kW</span>
            </dd>
          </div>
          <div>
            <dt>Énergie</dt>
            <dd>
              {formatKwh(latest?.energyKwh)} <span className="unit">kWh</span>
            </dd>
          </div>
          <div title={`Temps réel écoulé : ${formatDuration(realElapsed)}`}>
            <dt>Durée</dt>
            <dd>{formatDuration(simulatedSeconds(realElapsed))}</dd>
          </div>
        </dl>
      </div>

      <PowerChart points={points} times={times} origin={session.startedAt ? new Date(session.startedAt).getTime() : undefined} />

      <div className="live__actions">
        <button type="button" className="btn btn--danger-outline live__stop" onClick={() => setConfirming(true)} disabled={stopping}>
          <Square size={14} strokeWidth={ICON_STROKE} fill="currentColor" aria-hidden />
          {stopping ? 'Arrêt…' : 'Arrêter la charge'}
        </button>
        {station && (
          <p className="live__prices">
            Tarif : HP {formatMoney(station.peakPricePerKwh)}/kWh · HC {formatMoney(station.offPeakPricePerKwh)}/kWh. La facture est
            créée à l’arrêt.
          </p>
        )}
      </div>

      {confirming && (
        <ConfirmDialog
          tone="danger"
          title="Arrêter la charge ?"
          confirmLabel={stopping ? 'Arrêt…' : 'Arrêter la charge'}
          cancelLabel="Continuer à charger"
          busy={stopping}
          onConfirm={stop}
          onCancel={() => setConfirming(false)}
        >
          {latest ? `${formatKwh(latest.energyKwh)} kWh chargés, batterie à ${latest.socPercent ?? '—'} %. ` : ''}
          La borne est libérée et la facture est calculée avec l’énergie mesurée.
        </ConfirmDialog>
      )}
    </section>
  )
}
