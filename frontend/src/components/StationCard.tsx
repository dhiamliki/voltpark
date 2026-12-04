import { forwardRef } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { pluralize } from '../lib/plural'
import type { Charger, Station } from '../api/voltpark'
import { chargerSummary, sortedChargers } from '../lib/chargers'
import { chargerLabel, formatMoney, shortName } from '../lib/format'
import { isOnA1 } from '../lib/regions'
import { chargerState, chargerStyle, stationCounts } from '../lib/status'
import { StatusPill } from './StatusPill'
import { ICON_STROKE, Pill, Qty } from './ui'

/**
 * Fiche station : nom, adresse, operateur et corridor, compteurs de bornes, tarifs
 * heures pleines / creuses, puis les bornes. Chaque borne libre a son bouton "Charger maintenant" ;
 * "Reserver pour plus tard" est un lien secondaire.
 */
export const StationCard = forwardRef<HTMLElement, {
  station: Station
  distance?: number | null
  onChargeNow: (charger: Charger) => void
  /** le conducteur a deja une charge en cours : pas de second demarrage */
  charging?: boolean
  /** borne de la charge en cours du conducteur */
  myChargerId?: string
}>(function StationCard({ station, distance, onChargeNow, charging = false, myChargerId }, ref) {
  const counts = stationCounts(station)
  const chargers = sortedChargers(station)
  // une seule action pleine : la premiere borne libre
  const firstAvailable = chargers.find((c) => chargerState(c.status) === 'available')
  return (
    <article className="card station-card" aria-labelledby={`station-${station.id}`} ref={ref} tabIndex={-1}>
      <header className="station-card__head">
        <h2 id={`station-${station.id}`}>{shortName(station.name)}</h2>
        <p className="muted">{station.address}</p>
        <p className="muted">
          {station.operator ?? 'Opérateur non renseigné'}
          {isOnA1(station) && ' · Autoroute A1'}
          {distance != null && ` · ${distance.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`}
        </p>
      </header>

      <dl className="station-card__counts">
        <div>
          <dt>Total</dt>
          <dd>{counts.total}</dd>
        </div>
        <div>
          <dt>{pluralize(counts.available, 'Disponible')}</dt>
          <dd>{counts.available}</dd>
        </div>
        <div>
          <dt>{pluralize(counts.occupied, 'Occupée')}</dt>
          <dd>{counts.occupied}</dd>
        </div>
        {counts.out > 0 && (
          <div>
            <dt>Hors service</dt>
            <dd>{counts.out}</dd>
          </div>
        )}
      </dl>

      <dl className="facts station-card__prices">
        <div>
          <dt>Heures pleines (HP)</dt>
          <dd>
            <Qty>{`${formatMoney(station.peakPricePerKwh)}/kWh`}</Qty>
          </dd>
        </div>
        <div>
          <dt>Heures creuses (HC)</dt>
          <dd>
            <Qty>{`${formatMoney(station.offPeakPricePerKwh)}/kWh`}</Qty>
          </dd>
        </div>
      </dl>

        <h3 className="station-card__subtitle">Bornes</h3>
        <ul className="charger-rows" aria-label="Bornes de la station">
          {chargers.map((charger) => {
            const mine = charger.id === myChargerId
            const available = chargerState(charger.status) === 'available'
            return (
              <li key={charger.id} className="charger-row">
                <span className="charger-row__info">
                  <span className="charger-row__name" title={charger.id}>
                    {chargerSummary(charger)}
                  </span>
                  {mine ? (
                    <Pill tone="accent" dot>
                      Votre charge
                    </Pill>
                  ) : (
                    <StatusPill style={chargerStyle(charger.status)} />
                  )}
                </span>
                {mine ? (
                  <Link to="/charge" className="btn btn--outline btn--small charger-row__go">
                    Voir ma charge
                  </Link>
                ) : (
                  <>
                    {available ? (
                      <button
                        type="button"
                        className={`btn btn--small charger-row__go ${charger === firstAvailable ? 'btn--primary' : 'btn--outline'}`}
                        onClick={() => onChargeNow(charger)}
                        disabled={charging}
                        title={charging ? 'Vous avez déjà une charge en cours' : undefined}
                        aria-label={`Charger maintenant sur la ${chargerLabel(charger.id).toLowerCase()}`}
                      >
                        Charger maintenant
                      </button>
                    ) : null}
                  </>
                )}
              </li>
            )
          })}
        </ul>
        {charging && <p className="station-card__hint">Une charge est déjà en cours : arrêtez-la pour en démarrer une autre.</p>}

        <Link to={`/reservations?station=${station.id}`} className="link-button">
          Réserver pour plus tard <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
        </Link>
        <p className="station-card__note">Localisation réelle · disponibilité simulée</p>
    </article>
  )
})
