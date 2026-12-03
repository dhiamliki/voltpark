import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Activity, CalendarDays, ChevronRight, Clock, Globe, History, LogIn, LogOut, Server, UserCog, UserPlus, Zap } from 'lucide-react'
import { API_BASE_URL, ApiError } from '../api/client'
import type { Driver, DriverRequest } from '../api/voltpark'
import { DriverForm } from '../components/DriverForm'
import { ErrorBanner, ICON_STROKE, PageHeader, Pill } from '../components/ui'
import { pageMeta } from '../lib/pages'
import { SIMULATION_FACTOR } from '../lib/simulation'
import { stationCounts } from '../lib/status'
import { currentTariffPeriod } from '../lib/tariff'
import { useCharge } from '../state/ChargeContext'
import { useDriver } from '../state/DriverContext'

function ProfileForm({ driver }: { driver: Driver }) {
  const { updateDriver } = useDriver()
  const [values, setValues] = useState<DriverRequest>({
    name: driver.name ?? '', email: driver.email ?? '', badgeId: driver.badgeId ?? '', phoneNumber: driver.phoneNumber ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  useEffect(() => {
    setValues({ name: driver.name ?? '', email: driver.email ?? '', badgeId: driver.badgeId ?? '', phoneNumber: driver.phoneNumber ?? '' })
  }, [driver])

  const change = (field: keyof DriverRequest) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [field]: event.target.value }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (driver.id == null) return
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      await updateDriver(driver.id, { ...values, phoneNumber: values.phoneNumber || undefined })
      setSaved(true)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason : new ApiError(0, String(reason)))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {error && <ErrorBanner error={error} title="Modification impossible" />}
      {saved && <Pill tone="success" dot>Modifications enregistrées</Pill>}
      <label className="field"><span className="field__label">Nom complet</span><input className="input" value={values.name} onChange={change('name')} autoComplete="name" /></label>
      <label className="field"><span className="field__label">E-mail</span><input className="input" type="email" value={values.email} onChange={change('email')} autoComplete="email" /></label>
      <label className="field"><span className="field__label">Badge RFID</span><input className="input" value={values.badgeId} onChange={change('badgeId')} /></label>
      <label className="field"><span className="field__label">Téléphone</span><input className="input" value={values.phoneNumber ?? ''} onChange={change('phoneNumber')} autoComplete="tel" /></label>
      <div className="form__actions"><button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer les modifications'}</button></div>
    </form>
  )
}

function IdentifierSignIn() {
  const { drivers, selectDriver } = useDriver()
  const [identifier, setIdentifier] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = identifier.trim().toLowerCase()
    const match = drivers.find((item) => item.email?.toLowerCase() === value || item.badgeId?.toLowerCase() === value)
    if (match?.id != null) {
      selectDriver(match.id)
      return
    }
    setMessage('Aucun compte ne correspond à cet e-mail ou ce badge RFID.')
  }

  return (
    <form className="form settings__signin" onSubmit={submit} noValidate>
      {message && <p className="field__error">{message}</p>}
      <label className="field">
        <span className="field__label">E-mail ou badge RFID</span>
        <input className="input" value={identifier} onChange={(event) => { setIdentifier(event.target.value); setMessage(null) }} placeholder="nom@exemple.tn ou numéro de badge" autoComplete="username" />
      </label>
      <button type="submit" className="btn btn--outline"><LogIn size={16} strokeWidth={ICON_STROKE} aria-hidden /> Se connecter</button>
    </form>
  )
}

/** Parametres de la plateforme : etat de l'API, tarification, simulation et badge technique des bornes. */
export function SettingsPage() {
  const { stations, stationsError, refresh } = useCharge()
  const { driver, selectDriver } = useDriver()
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
        {driver ? (
          <>
            <section className="card card--padded settings__me" aria-labelledby="profile-title">
              <span className="avatar">{driver.name?.slice(0, 1).toUpperCase() ?? '?'}</span>
              <div>
                <h2 className="card__title" id="profile-title"><UserCog size={20} strokeWidth={ICON_STROKE} aria-hidden /> Mon compte</h2>
                <p className="muted">{driver.email} · Badge {driver.badgeId}</p>
              </div>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => selectDriver(null)}><LogOut size={16} strokeWidth={ICON_STROKE} aria-hidden /> Se déconnecter</button>
            </section>
            <section className="card card--padded" aria-labelledby="profile-edit-title">
              <h2 className="card__title" id="profile-edit-title"><UserCog size={20} strokeWidth={ICON_STROKE} aria-hidden /> Modifier mon compte</h2>
              <p className="muted">Mettez à jour vos informations personnelles et votre badge RFID.</p>
              <ProfileForm driver={driver} />
            </section>
          </>
        ) : (
          <>
            <section className="card card--padded" aria-labelledby="signin-title">
              <h2 className="card__title" id="signin-title"><LogIn size={20} strokeWidth={ICON_STROKE} aria-hidden /> Connexion par identifiant</h2>
              <p className="muted">Connectez-vous avec votre adresse e-mail ou votre badge RFID.</p>
              <IdentifierSignIn />
            </section>
            <section className="card card--padded" aria-labelledby="create-account-title">
              <h2 className="card__title" id="create-account-title"><UserPlus size={20} strokeWidth={ICON_STROKE} aria-hidden /> Nouveau compte</h2>
              <p className="muted">Créez votre profil conducteur avec un badge RFID autorisé.</p>
              <div className="settings__create"><DriverForm /></div>
            </section>
          </>
        )}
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
