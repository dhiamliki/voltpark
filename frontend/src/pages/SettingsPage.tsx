import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { CalendarDays, ChevronRight, Globe, History, KeyRound, LogOut, UserPlus } from 'lucide-react'
import { API_BASE_URL } from '../api/client'
import { DriverForm } from '../components/DriverForm'
import { Banner, ICON_STROKE, PageHeader } from '../components/ui'
import { initials } from '../lib/format'
import { pageMeta } from '../lib/pages'
import { useDriver } from '../state/DriverContext'

/** Parametres / Profil : le compte courant, la connexion par e-mail/badge et la creation d'un compte. */
export function SettingsPage() {
  const { drivers, driver, selectDriver } = useDriver()
  const [creating, setCreating] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [signinError, setSigninError] = useState<string | null>(null)
  const [signinSuccess, setSigninSuccess] = useState(false)
  const navigate = useNavigate()

  function handleSwitch(event: FormEvent) {
    event.preventDefault()
    const query = identifier.trim().toLowerCase()
    if (!query) {
      setSigninError('Saisissez une adresse e-mail ou un badge RFID.')
      setSigninSuccess(false)
      return
    }
    const match = drivers.find(
      (d) => d.email?.toLowerCase() === query || d.badgeId?.toLowerCase() === query,
    )
    if (!match?.id) {
      setSigninError('Aucun conducteur trouvé avec cet identifiant.')
      setSigninSuccess(false)
      return
    }
    setSigninError(null)
    setSigninSuccess(true)
    setIdentifier('')
    selectDriver(match.id)
  }

  return (
    <>
      <PageHeader title="Profil" subtitle={pageMeta('/parametres').subtitle} />
      <div className="settings">
        {driver ? (
          <section className="card card--padded settings__me" aria-label="Mon compte">
            <span className="avatar">{initials(driver.name)}</span>
            <div>
              <h2>{driver.name}</h2>
              <p className="muted">
                {driver.email} · badge {driver.badgeId}
              </p>
            </div>
            <ul className="settings__links">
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
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => {
                selectDriver(null)
                navigate('/accueil', { replace: true })
              }}
            >
              <LogOut size={16} strokeWidth={ICON_STROKE} aria-hidden /> Se déconnecter
            </button>
          </section>
        ) : (
          <section className="card card--padded settings__me" aria-label="Aucun compte connecté">
            <div>
              <h2>Aucun compte connecté</h2>
              <p className="muted">
                Créez un profil conducteur ou connectez votre compte ci-dessous pour réserver une borne et démarrer une charge.
              </p>
            </div>
          </section>
        )}

        <section className="card card--padded" aria-labelledby="signin-title">
          <h2 className="card__title" id="signin-title">
            <KeyRound size={20} strokeWidth={ICON_STROKE} aria-hidden /> Connexion par identifiant
          </h2>
          <p className="muted">
            Reconnectez un compte conducteur existant à l’aide de son adresse e-mail ou de son badge RFID.
          </p>
          <form className="form settings__signin" onSubmit={handleSwitch} noValidate>
            {signinError && <Banner tone="danger" title="Connexion impossible">{signinError}</Banner>}
            {signinSuccess && <Banner tone="info" title="Compte mis à jour">Le profil actif a été changé.</Banner>}
            <label className="field">
              <span className="field__label">E-mail ou badge RFID</span>
              <input
                className="input"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="nom@exemple.tn ou numéro de badge"
              />
            </label>
            <div className="form__actions">
              <button type="submit" className="btn btn--outline">
                Se connecter
              </button>
            </div>
          </form>
        </section>

        <section className="card card--padded" aria-labelledby="new-account-title">
          <h2 className="card__title" id="new-account-title">
            <UserPlus size={20} strokeWidth={ICON_STROKE} aria-hidden /> Nouveau compte
          </h2>
          {creating ? (
            <DriverForm onCreated={() => setCreating(false)} onCancel={() => setCreating(false)} />
          ) : (
            <>
              <p className="muted">
                Renseignez votre nom, votre e-mail et un identifiant de badge RFID autorisé pour créer votre profil conducteur.
              </p>
              <button type="button" className="btn btn--outline settings__create" onClick={() => setCreating(true)}>
                Créer un compte
              </button>
            </>
          )}
          <p className="settings__api muted">API : {API_BASE_URL}</p>
        </section>
      </div>
    </>
  )
}
