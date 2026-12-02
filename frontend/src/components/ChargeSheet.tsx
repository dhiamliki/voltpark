import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertCircle, AlertTriangle, BadgeCheck, Check, Clock3, LoaderCircle, PlugZap, X } from 'lucide-react'
import type { Charger, Station } from '../api/voltpark'
import { connectorName, powerLabel } from '../lib/chargers'
import { chargerLabel, formatMoney, shortName } from '../lib/format'
import { isOnA1 } from '../lib/regions'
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
 * "Charger maintenant" : station, borne, puissance, connecteur, prix et badge du conducteur.
 * "Demarrer la charge" envoie POST /sessions sans reservation, puis ouvre Ma charge.
 * Panneau lateral sur ordinateur, feuille du bas sur mobile. Sous le bouton, une ligne d'etat :
 * Demarrage..., Badge refuse (changer de compte), Borne occupee (choisir une autre borne),
 * Demarrage en attente (reessayer).
 */
export function ChargeSheet({ station, charger, onClose, onChooseAnother }: {
  station: Station
  charger: Charger
  onClose: () => void
  /** refus sur la borne (occupee, reservee...) : fermer et revenir a la liste des bornes */
  onChooseAnother: () => void
}) {
  const { driver, selectDriver } = useDriver()
  const { start, retry, busyKey, error, pending } = useStartSession()
  const startButton = useRef<HTMLButtonElement>(null)
  const failure = error ? startErrorTitle(error) : null
  const kind = failure?.kind ?? null

  // focus sur l'action principale, Echap ferme, focus rendu a l'element d'origine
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
  const missingAccount = !driver?.id
  const ref = error?.requestId ? <span className="state-row__ref">Réf. {error.requestId.slice(0, 8)}</span> : null

  let state: ReactNode = null
  if (missingAccount) {
    state = (
      <StateRow
        tone="info"
        icon={<AlertCircle size={20} strokeWidth={2} />}
        title="Compte conducteur requis"
        action={
          <Link to="/parametres" className="link-button" onClick={onClose}>
            Créer un compte ou se connecter
          </Link>
        }
      >
        Créez ou connectez votre compte conducteur pour démarrer une recharge.
      </StateRow>
    )
  } else if (starting) {
    state = (
      <StateRow tone="accent" icon={<LoaderCircle size={20} strokeWidth={2} className="spin" />} title="Démarrage…">
        La borne vérifie votre badge.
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
  } else if (failure && kind === 'badge') {
    state = (
      <StateRow
        tone="danger"
        live="assertive"
        icon={<X size={20} strokeWidth={2.5} />}
        title={failure.title}
        action={
          <button type="button" className="link-button" onClick={() => selectDriver(null)}>
            Changer de compte
          </button>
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

  const refused = kind === 'badge'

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
          </p>
          <p className="sheet__charger-id muted">{charger.id}</p>
          <p className="sheet__prices">
            <span>
              <abbr title="Heures pleines">HP</abbr> <span>{formatMoney(station.peakPricePerKwh)}/kWh</span>
            </span>
            <span className="sheet__sep" aria-hidden />
            <span>
              <abbr title="Heures creuses">HC</abbr> <span>{formatMoney(station.offPeakPricePerKwh)}/kWh</span>
            </span>
          </p>
        </div>

        {driver?.id && (
          <p className={`sheet__badge ${refused ? 'sheet__badge--refused' : ''}`}>
            <BadgeCheck size={18} strokeWidth={ICON_STROKE} aria-hidden />
            <span className="sheet__badge-label">Votre badge :</span>
            <span className="sheet__badge-id">{driver.badgeId}</span>
            <span className="sheet__badge-check" aria-label={refused ? 'refusé' : 'badge du compte'}>
              {refused ? <X size={14} strokeWidth={3} /> : <Check size={14} strokeWidth={3} />}
            </span>
          </p>
        )}

        <button
          ref={startButton}
          type="button"
          className="btn btn--primary btn--block sheet__start"
          onClick={() => start(charger.id ?? '')}
          disabled={missingAccount || busyKey !== null || pending != null || kind === 'charger' || kind === 'badge'}
        >
          {starting ? 'Démarrage…' : 'Démarrer la charge'}
        </button>

        {state ? <div className="sheet__state">{state}</div> : (
          <p className="sheet__note">Sans réservation : la borne vérifie votre badge, puis la charge démarre.</p>
        )}
      </section>
    </div>
  )
}
