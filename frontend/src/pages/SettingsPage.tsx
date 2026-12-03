import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { ApiError } from '../api/client'
import type { Driver, DriverRequest } from '../api/voltpark'
import { DemoAccounts } from '../components/DemoAccounts'
import { DriverForm } from '../components/DriverForm'
import { Banner, ErrorBanner, ICON_STROKE, PageHeader, Pill } from '../components/ui'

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
    <form className="form" onSubmit={submit} noValidate>
      {message && <p className="field__error">{message}</p>}
      <label className="field">
        <span className="field__label">E-mail ou badge RFID</span>
        <input className="input" value={identifier} onChange={(event) => { setIdentifier(event.target.value); setMessage(null) }} placeholder="nom@exemple.tn ou numéro de badge" autoComplete="username" />
      </label>
      <button type="submit" className="btn btn--outline">Se connecter</button>
    </form>
  )
}

/** Parametres de la plateforme : etat de l'API, tarification, simulation et badge technique des bornes. */
export function SettingsPage() {
  useCharge()
  const { driver, selectDriver } = useDriver()
  const period = currentTariffPeriod()
  const [created, setCreated] = useState<Driver | null>(null)
  const createdBanner = useRef<HTMLDivElement>(null)

  // le formulaire est plus bas dans la page : le badge genere vient a l'ecran
  useEffect(() => {
    if (created) createdBanner.current?.scrollIntoView?.({ block: 'center' })
  }, [created])

  return (
    <>
      <PageHeader title="Paramètres" />
      <div className="settings">
        {driver ? (
          <>
            {created?.id === driver.id && (
              <div ref={createdBanner} className="settings__created">
                <Banner title="Compte créé">
                  Votre badge <strong>{created?.badgeId}</strong> a été généré et enregistré auprès des bornes.
                </Banner>
              </div>
            )}
            <section className="settings__me" aria-labelledby="profile-title">
              <span className="avatar">{driver.name?.slice(0, 1).toUpperCase() ?? '?'}</span>
              <div>
                <h2 className="section-title" id="profile-title">Mon compte</h2>
                <p className="muted">{driver.email} · Badge {driver.badgeId}</p>
              </div>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => selectDriver(null)}>Se déconnecter</button>
            </section>
            <section className="section" aria-labelledby="profile-edit-title">
              <h2 className="section-title" id="profile-edit-title">Modifier mon compte</h2>
              <p className="section__intro">Mettez à jour vos informations personnelles et votre badge RFID.</p>
              <ProfileForm driver={driver} />
            </section>
          </>
        ) : (
          <>
            <DemoAccounts />
            <section className="section" aria-labelledby="signin-title">
              <h2 className="section-title" id="signin-title">Connexion par identifiant</h2>
              <p className="section__intro">Connectez-vous avec votre adresse e-mail ou votre badge RFID.</p>
              <IdentifierSignIn />
            </section>
            <section className="section" aria-labelledby="create-account-title">
              <h2 className="section-title" id="create-account-title">Nouveau compte</h2>
              <p className="section__intro">Votre badge RFID est attribué automatiquement et enregistré auprès des bornes.</p>
              <DriverForm onCreated={setCreated} />
            </section>
          </>
        )}

        <section className="section" aria-labelledby="tariff-config-title">
          <h2 className="section-title" id="tariff-config-title">Grille horaire de tarification</h2>
          <p className="section__intro">
            La facturation distingue automatiquement la période en heure locale (Africa/Tunis) et applique les frais d’occupation après 15 minutes gratuites.
          </p>
          <dl className="facts">
            <div>
              <dt>Période actuelle</dt>
              <dd>
                <Pill tone="neutral">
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

        <section className="section" aria-labelledby="shortcuts-title">
          <h2 className="section-title" id="shortcuts-title">Accès rapides</h2>
          <ul className="settings__links">
            <li>
              <Link to="/carte" className="settings__link">
                Tableau de bord des stations
                <ChevronRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </li>
            <li>
              <Link to="/reservations" className="settings__link">
                Réservations
                <ChevronRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </li>
            <li>
              <Link to="/historique" className="settings__link">
                Historique et factures
                <ChevronRight size={18} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </>
  )
}
