import { forwardRef } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Building2, MapPin, Navigation } from 'lucide-react'
import { pluralize } from '../lib/plural'
import type { Charger, Station } from '../api/voltpark'
import { chargerSummary, sortedChargers } from '../lib/chargers'
import { chargerLabel, formatMoney, shortName } from '../lib/format'
import { isOnA1 } from '../lib/regions'
import { chargerState, chargerStyle, stationCounts } from '../lib/status'
import { StationScene } from './Illustrations'
import { StatusPill } from './StatusPill'
import { ICON_STROKE, Pill } from './ui'

/**
 * Fiche station : illustration, corridor, nom, adresse, operateur, compteurs de bornes, tarifs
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
  return (
    <article className="card station-card" aria-labelledby={`station-${station.id}`} ref={ref} tabIndex={-1}>
      <div className="station-card__scene">
        <StationScene />
      </div>

      <div className="station-card__body">
        {isOnA1(station) && (
          <Pill tone="accent" small>
            Autoroute A1
          </Pill>
        )}
        <h2 id={`station-${station.id}`}>{shortName(station.name)}</h2>
        <p className="station-card__line">
          <MapPin size={16} strokeWidth={ICON_STROKE} aria-hidden />
          <span>{station.address}</span>
        </p>
        <p className="station-card__line">
          <Building2 size={16} strokeWidth={ICON_STROKE} aria-hidden />
          <span>{station.operator ?? 'Opérateur non renseigné'}</span>
          {distance != null && (
            <span className="station-card__distance">
              <Navigation size={14} strokeWidth={ICON_STROKE} aria-hidden />
              {distance.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km
            </span>
          )}
        </p>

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

        <dl className="station-card__prices">
          <div>
            <dt title="Heures pleines">HP</dt>
            <dd>{formatMoney(station.peakPricePerKwh)}/kWh</dd>
          </div>
          <div>
            <dt title="Heures creuses">HC</dt>
            <dd>{formatMoney(station.offPeakPricePerKwh)}/kWh</dd>
          </div>
        </dl>

        <h3 className="station-card__subtitle">Bornes</h3>
        <ul className="charger-rows" aria-label="Bornes de la station">
          {sortedChargers(station).map((charger) => {
            const mine = charger.id === myChargerId
            const available = chargerState(charger.status) === 'available'
            return (
              <li key={charger.id} className="charger-row">
                <span className="charger-row__info">
                  <span className="charger-row__name" title={charger.id}>
                    {chargerSummary(charger)}
                  </span>
                  {mine ? (
                    <Pill tone="accent" dot small>
                      Votre charge
                    </Pill>
                  ) : (
                    <StatusPill style={chargerStyle(charger.status)} small />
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
                        className="btn btn--primary btn--small charger-row__go"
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

        <Link to={`/reservations?station=${station.id}`} className="link-button station-card__later">
          Réserver pour plus tard <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
        </Link>
        <p className="station-card__note">Localisation réelle · disponibilité simulée</p>
      </div>
    </article>
  )
})
