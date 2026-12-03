import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertCircle, AlertTriangle, BadgeCheck, CalendarDays, Check, Clock3, LoaderCircle, PlugZap, X } from 'lucide-react'
import type { Charger, Station } from '../api/voltpark'
import { connectorName, powerLabel } from '../lib/chargers'
import { chargerLabel, formatMoney, shortName } from '../lib/format'
import { isOnA1 } from '../lib/regions'
import { currentMode, currentTariffPeriod } from '../lib/tariff'
import { useStartSession } from '../lib/useStartSession'
import { useDriver } from '../state/DriverContext'
import { StationThumb } from './Illustrations'
import { startErrorTitle } from './sessionParts'
import { ICON_STROKE, Pill, type PillTone } from './ui'

/** Une ligne d'etat sous "Demarrer la charge" : icone ronde, titre colore, detail et action suivante. */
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
      <StateRow tone="accent" icon={<LoaderCircle size={20} strokeWidth={2} className="spin" />} title="Démarrage…">
        Initialisation de la session sur la borne.
      </StateRow>
    )
  } else if (pending) {
    state = (
      <StateRow
        tone="warning"
        icon={<Clock3 size={20} strokeWidth={2} />}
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
        icon={<X size={20} strokeWidth={2.5} />}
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
        icon={<AlertTriangle size={20} strokeWidth={2} />}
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
      <StateRow tone="danger" live="assertive" icon={<AlertCircle size={20} strokeWidth={2} />} title={failure.title}>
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

        <div className="sheet__station">
          <span className="sheet__thumb">
            <StationThumb />
          </span>
          <div id="charge-sheet-station">
            <h3>{shortName(station.name)}</h3>
            <p className="muted">{station.address}</p>
            {isOnA1(station) && (
              <Pill tone="accent" small>
                Autoroute A1
              </Pill>
            )}
          </div>
        </div>

        <div className="sheet__charger">
          <p className="sheet__charger-line">
            <PlugZap size={18} strokeWidth={ICON_STROKE} aria-hidden />
            <strong>{chargerLabel(charger.id)}</strong>
            <span aria-hidden>·</span>
            <span>{powerLabel(charger.maxPowerKw)}</span>
            <span aria-hidden>·</span>
            <span>{connectorName(charger)}</span>
            <span aria-hidden>·</span>
            <span>{currentMode(charger)}</span>
          </p>
          <p className="sheet__charger-id muted">
            {charger.id}
            {charger.chargerType ? ` · Protocole ${charger.chargerType}` : ''}
          </p>
          <p className="sheet__prices">
            <span>
              <abbr title="Heures pleines">HP</abbr> <span>{formatMoney(station.peakPricePerKwh)}/kWh</span>
            </span>
            <span className="sheet__sep" aria-hidden />
            <span>
              <abbr title="Heures creuses">HC</abbr> <span>{formatMoney(station.offPeakPricePerKwh)}/kWh</span>
            </span>
            {station.idleFeePerMinute != null && (
              <>
                <span className="sheet__sep" aria-hidden />
                <span>Occ. {formatMoney(station.idleFeePerMinute)}/min</span>
              </>
            )}
          </p>
        </div>

        <p className={`sheet__badge ${refused ? 'sheet__badge--refused' : ''}`}>
          <BadgeCheck size={18} strokeWidth={ICON_STROKE} aria-hidden />
          <span className="sheet__badge-label">
            Tarif actif ({tariff.code}) · {driver?.badgeId ? <>Badge <span>{driver.badgeId}</span></> : 'Aucun compte choisi'}
          </span>
          <span className="sheet__badge-check" aria-label={refused ? 'refusé' : driver ? 'prêt' : 'compte requis'}>
            {refused || !driver ? <X size={14} strokeWidth={3} /> : <Check size={14} strokeWidth={3} />}
          </span>
        </p>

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
          className="btn btn--outline btn--block"
          onClick={onClose}
        >
          <CalendarDays size={16} strokeWidth={ICON_STROKE} aria-hidden /> Réserver cette borne pour plus tard
        </Link>

        {state ? (
          <div className="sheet__state">{state}</div>
        ) : (
          <p className="sheet__note">
            {driver
              ? 'Démarrez la charge et suivez la puissance en direct.'
              : 'Un compte est nécessaire : la charge est facturée à son conducteur.'}
          </p>
        )}
      </section>
    </div>
  )
}
