import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertCircle, AlertTriangle, Check, Clock3, LoaderCircle, X } from 'lucide-react'
import type { Charger, Station } from '../api/voltpark'
import { connectorName, powerLabel } from '../lib/chargers'
import { chargerLabel, formatMoney, shortName } from '../lib/format'
import { isOnA1 } from '../lib/regions'
import { currentMode, currentTariffPeriod } from '../lib/tariff'
import { useStartSession } from '../lib/useStartSession'
import { useDriver } from '../state/DriverContext'
import { startErrorTitle } from './sessionParts'
import { ICON_STROKE, Qty, type PillTone } from './ui'

/** Une ligne d'etat sous "Demarrer la charge" : icone, titre colore, detail et action suivante. */
function StateRow({ tone, icon, title, children, action, live = 'polite' }: {
  tone: PillTone
  icon: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
  live?: 'polite' | 'assertive'
}) {
  return (
    <div className={`state-row state-row--${tone}`} role={live === 'assertive' ? 'alert' : 'status'}>
      <span className={`state-row__icon tone-${tone}`} aria-hidden>
        {icon}
      </span>
      <div className="state-row__body">
        <p className="state-row__title">{title}</p>
        {children && <div className="state-row__text">{children}</div>}
        {action && <div className="state-row__action">{action}</div>}
      </div>
    </div>
  )
}

/**
 * "Charger maintenant" : station, borne, puissance, connecteur, tarifs complets et demarrage direct
 * pour le compte choisi ; sans compte, le bouton mene au choix du compte.
 */
export function ChargeSheet({ station, charger, onClose, onChooseAnother }: {
  station: Station
  charger: Charger
  onClose: () => void
  onChooseAnother: () => void
}) {
  const { driver, loading: driversLoading } = useDriver()
  const { start, retry, busyKey, error, pending } = useStartSession()
  const startButton = useRef<HTMLButtonElement>(null)
  const failure = error ? startErrorTitle(error) : null
  const kind = failure?.kind ?? null
  const tariff = currentTariffPeriod()

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    startButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [onClose])

  const starting = busyKey === charger.id
  const retrying = pending != null && busyKey === `retry-${pending.id}`
  const ref = error?.requestId ? <span className="state-row__ref">Réf. {error.requestId.slice(0, 8)}</span> : null

  let state: ReactNode = null
  if (starting) {
    state = (
      <StateRow tone="accent" icon={<LoaderCircle size={18} strokeWidth={2} className="spin" />} title="Démarrage…">
        Initialisation de la session sur la borne.
      </StateRow>
    )
  } else if (pending) {
    state = (
      <StateRow
        tone="warning"
        icon={<Clock3 size={18} strokeWidth={2} />}
        title="Démarrage en attente"
        action={
          <>
            <button type="button" className="link-button" onClick={() => retry(pending)} disabled={busyKey !== null}>
              {retrying ? 'Nouvel essai…' : 'Réessayer'}
            </button>
            <Link to="/charge" className="link-button link-button--quiet" onClick={onClose}>
              Voir ma charge
            </Link>
          </>
        }
      >
        La passerelle des bornes ne répond pas. La borne reste gardée pour vous : réessayez dans un instant.
        {ref}
      </StateRow>
    )
  } else if (failure && (kind === 'badge' || kind === 'account')) {
    state = (
      <StateRow
        tone="danger"
        live="assertive"
        icon={<X size={18} strokeWidth={2.5} />}
        title={failure.title}
        action={
          <Link to="/parametres" className="link-button" onClick={onClose}>
            {kind === 'account' ? 'Changer de compte dans Paramètres' : 'Changer de badge dans Paramètres'}
          </Link>
        }
      >
        {failure.hint}
        {ref}
      </StateRow>
    )
  } else if (failure && kind === 'charger') {
    state = (
      <StateRow
        tone="warning"
        live="assertive"
        icon={<AlertTriangle size={18} strokeWidth={2} />}
        title={failure.title}
        action={
          <button type="button" className="link-button" onClick={onChooseAnother}>
            Choisir une autre borne
          </button>
        }
      >
        {error?.message}
        {ref}
      </StateRow>
    )
  } else if (failure) {
    state = (
      <StateRow tone="danger" live="assertive" icon={<AlertCircle size={18} strokeWidth={2} />} title={failure.title}>
        {failure.replaceMessage ? failure.hint : error?.message}
        {ref}
      </StateRow>
    )
  }

  const refused = kind === 'badge' || kind === 'account'

  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-backdrop" aria-label="Fermer" tabIndex={-1} onClick={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="charge-sheet-title" aria-describedby="charge-sheet-station">
        <span className="sheet__handle" aria-hidden />
        <header className="sheet__header">
          <h2 id="charge-sheet-title">Charger maintenant</h2>
          <button type="button" className="icon-button" aria-label="Fermer" onClick={onClose}>
            <X size={20} strokeWidth={ICON_STROKE} />
          </button>
        </header>

        <div className="sheet__station" id="charge-sheet-station">
          <h3>{shortName(station.name)}</h3>
          <p className="muted">
            {station.address}
            {isOnA1(station) && ' · Autoroute A1'}
          </p>
        </div>

        <dl className="facts sheet__facts">
          <div>
            <dt>Borne</dt>
            <dd>
              <strong>{chargerLabel(charger.id)}</strong>
              <span className="sheet__charger-id">{charger.id}</span>
            </dd>
          </div>
          <div>
            <dt>Puissance</dt>
            <dd>
              <Qty>{powerLabel(charger.maxPowerKw)}</Qty> <span className="muted">{currentMode(charger)}</span>
            </dd>
          </div>
          <div>
            <dt>Connecteur</dt>
            <dd>{connectorName(charger)}</dd>
          </div>
          {charger.chargerType && (
            <div>
              <dt>Protocole</dt>
              <dd>{charger.chargerType}</dd>
            </div>
          )}
          <div className={tariff.isPeak ? 'is-current' : undefined}>
            <dt>Heures pleines (HP){tariff.isPeak && <span className="sheet__current">Tarif actif</span>}</dt>
            <dd>
              <Qty>{`${formatMoney(station.peakPricePerKwh)}/kWh`}</Qty>
            </dd>
          </div>
          <div className={tariff.isPeak ? undefined : 'is-current'}>
            <dt>Heures creuses (HC){!tariff.isPeak && <span className="sheet__current">Tarif actif</span>}</dt>
            <dd>
              <Qty>{`${formatMoney(station.offPeakPricePerKwh)}/kWh`}</Qty>
            </dd>
          </div>
          {station.idleFeePerMinute != null && (
            <div>
              <dt>Occupation</dt>
              <dd>
                <Qty>{`${formatMoney(station.idleFeePerMinute)}/min`}</Qty>
              </dd>
            </div>
          )}
          <div>
            <dt>Badge</dt>
            <dd className={refused ? 'tone-danger' : driver ? 'tone-success' : undefined}>
              <span className="sheet__badge">
                <span>{driver?.badgeId ?? 'Aucun compte choisi'}</span>
                <span role="img" aria-label={refused ? 'refusé' : driver ? 'prêt' : 'compte requis'}>
                  {refused || !driver ? <X size={16} strokeWidth={2.5} /> : <Check size={16} strokeWidth={2.5} />}
                </span>
              </span>
            </dd>
          </div>
        </dl>

        <button
          ref={startButton}
          type="button"
          className="btn btn--primary btn--block sheet__start"
          onClick={() => start(charger.id ?? '')}
          disabled={(!driver && driversLoading) || busyKey !== null || pending != null || kind === 'charger' || refused}
        >
          {starting ? 'Démarrage…' : driver || driversLoading ? 'Démarrer la charge' : 'Choisir un compte pour charger'}
        </button>

        <Link
          to={`/reservations?station=${station.id}&charger=${encodeURIComponent(charger.id ?? '')}`}
          className="link-button sheet__later"
          onClick={onClose}
        >
          Réserver cette borne pour plus tard
        </Link>

        {state ? (
          <div className="sheet__state">{state}</div>
        ) : (
          !driver && <p className="sheet__note">Un compte est nécessaire : la charge est facturée à son conducteur.</p>
        )}
      </section>
    </div>
  )
}
