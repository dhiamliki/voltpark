import { useState, type FormEvent } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { Menu, UserPlus, X, Zap } from 'lucide-react'
import { DriverForm } from '../components/DriverForm'
import { Logo } from '../components/Layout'
import { Banner, ErrorBanner, ICON_STROKE } from '../components/ui'
import { useDriver } from '../state/DriverContext'
import {
  AboutSection,
  ContactSection,
  HomeSection,
  OverviewSection,
  ServicesSection,
  type LandingSection,
} from './LandingSections'

const LANDING_NAV: Array<{ to: string; label: string; section: LandingSection }> = [
  { to: '/accueil', label: 'Accueil', section: 'home' },
  { to: '/about', label: 'À propos', section: 'about' },
  { to: '/services', label: 'Services', section: 'services' },
  { to: '/overview', label: 'Aperçu', section: 'overview' },
  { to: '/contact', label: 'Contact', section: 'contact' },
]

function AccountModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { drivers, selectDriver } = useDriver()
  const [tab, setTab] = useState<'create' | 'signin'>('create')
  const [identifier, setIdentifier] = useState('')
  const [signinError, setSigninError] = useState<string | null>(null)

  function handleSignIn(event: FormEvent) {
    event.preventDefault()
    const query = identifier.trim().toLowerCase()
    if (!query) {
      setSigninError('Saisissez votre adresse e-mail ou votre numéro de badge RFID.')
      return
    }
    const match = drivers.find(
      (d) => d.email?.toLowerCase() === query || d.badgeId?.toLowerCase() === query,
    )
    if (!match?.id) {
      setSigninError('Aucun conducteur trouvé avec cet identifiant.')
      return
    }
    setSigninError(null)
    selectDriver(match.id)
    onSuccess()
  }

  return (
    <div className="sheet-layer sheet-layer--center" role="dialog" aria-modal="true" aria-labelledby="account-modal-title">
      <button type="button" className="sheet-backdrop" aria-label="Fermer" onClick={onClose} />
      <div className="dialog landing-modal">
        <div className="landing-modal__header">
          <h2 id="account-modal-title">{tab === 'create' ? 'Créer un compte conducteur' : 'Connexion conducteur'}</h2>
          <button type="button" className="icon-button" aria-label="Fermer" onClick={onClose}>
            <X size={18} strokeWidth={ICON_STROKE} />
          </button>
        </div>

        <div className="tabs landing-modal__tabs" role="tablist" aria-label="Mode de connexion">
          <button
            type="button"
            role="tab"
            className={`tabs__tab ${tab === 'create' ? 'is-active' : ''}`}
            aria-selected={tab === 'create'}
            onClick={() => setTab('create')}
          >
            Créer un compte
          </button>
          <button
            type="button"
            role="tab"
            className={`tabs__tab ${tab === 'signin' ? 'is-active' : ''}`}
            aria-selected={tab === 'signin'}
            onClick={() => setTab('signin')}
          >
            J’ai déjà un compte
          </button>
        </div>

        {tab === 'create' ? (
          <DriverForm onCreated={onSuccess} onCancel={onClose} />
        ) : (
          <form className="form" onSubmit={handleSignIn} noValidate>
            {signinError && <Banner tone="danger" title="Connexion impossible">{signinError}</Banner>}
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
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" className="btn btn--primary">
                Se connecter
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

/**
 * Page d'accueil publique (landing page) : navigation vers Accueil, À propos, Services,
 * Aperçu et Contact, accès à la carte ou création d'un compte conducteur.
 */
export function WelcomePage({ section = 'home' }: { section?: LandingSection }) {
  const { driver, loading, error, reload } = useDriver()
  const [accountOpen, setAccountOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

  const enterApp = () => {
    navigate(driver?.id != null ? '/' : '/carte')
  }

  const renderSection = () => {
    const props = {
      onEnterApp: enterApp,
      onOpenAccount: () => setAccountOpen(true),
      entering: loading && driver == null,
    }
    switch (section) {
      case 'about':
        return <AboutSection {...props} />
      case 'services':
        return <ServicesSection {...props} />
      case 'overview':
        return <OverviewSection {...props} />
      case 'contact':
        return <ContactSection />
      default:
        return <HomeSection {...props} />
    }
  }

  return (
    <div className="landing">
      <header className="landing-header">
        <div className="landing-header__inner">
          <Link to="/accueil" className="landing-header__brand" aria-label="VoltPark — Accueil">
            <Logo />
          </Link>

          <nav className="landing-nav" aria-label="Navigation principale">
            {LANDING_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `landing-nav__link ${isActive || section === item.section ? 'is-active' : ''}`
                }
                aria-current={section === item.section ? 'page' : undefined}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="landing-header__actions">
            <button type="button" className="btn btn--ghost btn--small" onClick={() => setAccountOpen(true)}>
              <UserPlus size={16} strokeWidth={ICON_STROKE} aria-hidden /> Compte
            </button>
            <button type="button" className="btn btn--primary btn--small" onClick={enterApp}>
              <Zap size={15} strokeWidth={2} fill="currentColor" aria-hidden /> Accéder à la carte
            </button>
          </div>

          <button
            type="button"
            className="icon-button landing-header__burger"
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} strokeWidth={ICON_STROKE} /> : <Menu size={20} strokeWidth={ICON_STROKE} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="landing-mobile-nav" aria-label="Menu mobile">
            {LANDING_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={`landing-mobile-nav__link ${section === item.section ? 'is-active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="landing-mobile-nav__actions">
              <button
                type="button"
                className="btn btn--outline btn--block"
                onClick={() => {
                  setMobileMenuOpen(false)
                  setAccountOpen(true)
                }}
              >
                <UserPlus size={16} strokeWidth={ICON_STROKE} aria-hidden /> Créer un compte
              </button>
              <button
                type="button"
                className="btn btn--primary btn--block"
                onClick={() => {
                  setMobileMenuOpen(false)
                  enterApp()
                }}
              >
                <Zap size={16} strokeWidth={2} fill="currentColor" aria-hidden /> Accéder à la carte
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="landing-main">
        {error && (
          <div className="landing-error">
            <ErrorBanner
              error={error}
              title="Impossible de joindre le serveur VoltPark"
              actions={
                <button type="button" className="btn btn--ghost btn--small" onClick={reload}>
                  Réessayer
                </button>
              }
            />
          </div>
        )}
        {renderSection()}
      </main>

      <footer className="landing-footer">
        <div className="landing-footer__inner">
          <div className="landing-footer__brand">
            <Logo plain />
            <span className="muted">Plateforme de recharge électrique · Données stations Open Charge Map (CC BY 4.0)</span>
          </div>
          <nav className="landing-footer__links" aria-label="Pied de page">
            {LANDING_NAV.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>

      {accountOpen && (
        <AccountModal
          onClose={() => setAccountOpen(false)}
          onSuccess={() => {
            setAccountOpen(false)
            navigate('/', { replace: true })
          }}
        />
      )}
    </div>
  )
}
