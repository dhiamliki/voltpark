import { Link } from 'react-router'
import { Activity, BadgeCheck, CalendarDays, ChevronRight, Clock, Globe, History, Server, Zap } from 'lucide-react'
import { API_BASE_URL } from '../api/client'
import { ICON_STROKE, PageHeader, Pill } from '../components/ui'
import { pageMeta } from '../lib/pages'
import { SIMULATION_FACTOR } from '../lib/simulation'
import { stationCounts } from '../lib/status'
import { currentTariffPeriod } from '../lib/tariff'
import { useCharge } from '../state/ChargeContext'
import { useDriver } from '../state/DriverContext'

/** Parametres de la plateforme : etat de l'API, tarification, simulation et badge technique des bornes. */
export function SettingsPage() {
  const { stations, stationsError, refresh } = useCharge()
  const { drivers, driver, selectDriver } = useDriver()
  const period = currentTariffPeriod()

  const totals = stations.reduce(
    (acc, s) => {
      const c = stationCounts(s)
      acc.total += c.total
      acc.available += c.available
      return acc
    },
    { total: 0, available: 0 },
  )

  return (
    <>
      <PageHeader title="Paramètres" subtitle={pageMeta('/parametres').subtitle} />
      <div className="settings">
        <section className="card card--padded" aria-labelledby="platform-status-title">
          <div className="settings__head">
            <h2 className="card__title" id="platform-status-title">
              <Server size={20} strokeWidth={ICON_STROKE} aria-hidden /> État de la plateforme
            </h2>
            <Pill tone={stationsError ? 'danger' : 'success'} dot>
              {stationsError ? 'Hors ligne' : 'Connectée'}
            </Pill>
          </div>
          <dl className="facts">
            <div>
              <dt>Passerelle API</dt>
              <dd>{API_BASE_URL}</dd>
            </div>
            <div>
              <dt>Stations actives</dt>
              <dd>{stations.length} stations</dd>
            </div>
            <div>
              <dt>Bornes disponibles</dt>
              <dd>
                {totals.available} / {totals.total} bornes libres
              </dd>
            </div>
            <div>
              <dt>Accélération simulateur</dt>
              <dd>×{SIMULATION_FACTOR} (1 s réelle = {SIMULATION_FACTOR} s simulées)</dd>
            </div>
          </dl>
          <div className="form__actions">
            <button type="button" className="btn btn--outline btn--small" onClick={() => void refresh()}>
              Actualiser les données
            </button>
          </div>
        </section>

        <section className="card card--padded" aria-labelledby="tariff-config-title">
          <h2 className="card__title" id="tariff-config-title">
            <Clock size={20} strokeWidth={ICON_STROKE} aria-hidden /> Grille horaire de tarification
          </h2>
          <p className="muted">
            La facturation distingue automatiquement la période en heure locale (Africa/Tunis) et applique les frais d’occupation après 15 minutes gratuites.
          </p>
          <dl className="facts">
            <div>
              <dt>Période actuelle</dt>
              <dd>
                <Pill tone={period.isPeak ? 'warning' : 'success'} small>
                  {period.code} · {period.label}
                </Pill>
              </dd>
            </div>
            <div>
              <dt>Heures pleines (HP)</dt>
              <dd>08:00 – 20:00</dd>
            </div>
            <div>
              <dt>Heures creuses (HC)</dt>
              <dd>20:00 – 08:00</dd>
            </div>
            <div>
              <dt>Frais d’occupation</dt>
              <dd>15 premières min gratuites après fin de charge</dd>
            </div>
          </dl>
        </section>

        {drivers.length > 0 && (
          <section className="card card--padded" aria-labelledby="rfid-terminal-title">
            <h2 className="card__title" id="rfid-terminal-title">
              <BadgeCheck size={20} strokeWidth={ICON_STROKE} aria-hidden /> Badge RFID du terminal
            </h2>
            <p className="muted">
              Aucun compte n’est requis pour utiliser le tableau de bord. Ce badge technique est envoyé automatiquement lors du démarrage d’une borne ou d’une réservation.
            </p>
            <label className="field">
              <span className="field__label">Badge actif</span>
              <select
                className="input"
                value={driver?.id ?? ''}
                onChange={(e) => selectDriver(e.target.value ? Number(e.target.value) : null)}
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.badgeId} · {d.name}
                  </option>
                ))}
              </select>
            </label>
          </section>
        )}

        <section className="card card--padded" aria-labelledby="shortcuts-title">
          <h2 className="card__title" id="shortcuts-title">
            <Activity size={20} strokeWidth={ICON_STROKE} aria-hidden /> Accès rapides
          </h2>
          <ul className="settings__links">
            <li>
              <Link to="/carte" className="settings__link">
                <Zap size={18} strokeWidth={ICON_STROKE} aria-hidden /> Tableau de bord des stations
                <ChevronRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </li>
            <li>
              <Link to="/reservations" className="settings__link">
                <CalendarDays size={18} strokeWidth={ICON_STROKE} aria-hidden /> Réservations
                <ChevronRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </li>
            <li>
              <Link to="/historique" className="settings__link">
                <History size={18} strokeWidth={ICON_STROKE} aria-hidden /> Historique et factures
                <ChevronRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </li>
            <li>
              <Link to="/accueil" className="settings__link">
                <Globe size={18} strokeWidth={ICON_STROKE} aria-hidden /> Présentation du projet
                <ChevronRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </>
  )
}
