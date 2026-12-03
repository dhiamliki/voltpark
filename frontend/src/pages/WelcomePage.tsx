import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { Menu, X, Zap } from 'lucide-react'
import { Logo } from '../components/Layout'
import { ErrorBanner, ICON_STROKE } from '../components/ui'
import { useCharge } from '../state/ChargeContext'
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

/**
 * Page de presentation publique : acces direct au tableau de bord et aux stations sans compte.
 */
export function WelcomePage({ section = 'home' }: { section?: LandingSection }) {
  const { stationsError, refresh } = useCharge()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

  const enterApp = () => {
    navigate('/carte')
  }

  const renderSection = () => {
    const props = {
      onEnterApp: enterApp,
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
        {stationsError && (
          <div className="landing-error">
            <ErrorBanner
              error={stationsError}
              title="Impossible de joindre le serveur VoltPark"
              actions={
                <button type="button" className="btn btn--ghost btn--small" onClick={() => void refresh()}>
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
              <Link key={item.to} to={item.to} aria-label={`Pied de page — ${item.label}`}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  )
}
