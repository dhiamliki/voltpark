import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { CalendarDays, FileText, Globe, History, Map as MapIcon, Search, Settings, UserRound, Zap } from 'lucide-react'
import { pageMeta } from '../lib/pages'
import { useCharge } from '../state/ChargeContext'
import { useDriver } from '../state/DriverContext'
import { useSearch } from '../state/SearchContext'
import { WelcomePage } from '../pages/WelcomePage'
import { ChargeBar } from './ChargeBar'
import { DriverMenu } from './DriverMenu'
import { NotificationBell } from './NotificationBell'
import { ICON_STROKE } from './ui'

/** Le parcours principal : trouver une borne, charger, puis retrouver ses reservations et factures. */
const NAV = [
  { to: '/', label: 'Carte', icon: MapIcon, end: true },
  { to: '/charge', label: 'Ma charge', icon: Zap },
  { to: '/reservations', label: 'Réservations', icon: CalendarDays },
  { to: '/historique', label: 'Historique et factures', icon: History },
]

/** Onglets du bas sur mobile (les reservations sont dans le menu du compte et la page Profil). */
const TABS = [
  { to: '/', label: 'Carte', icon: MapIcon, match: (p: string) => p === '/' },
  { to: '/charge', label: 'Ma charge', icon: Zap, match: (p: string) => p.startsWith('/charge') },
  { to: '/historique', label: 'Factures', icon: FileText, match: (p: string) => p.startsWith('/historique') || p.startsWith('/factures') },
  { to: '/parametres', label: 'Profil', icon: UserRound, match: (p: string) => p.startsWith('/parametres') },
]

export function Logo({ dark = false, plain = false }: { dark?: boolean; plain?: boolean }) {
  return (
    <span className={`logo ${dark ? 'logo--dark' : ''} ${plain ? 'logo--plain' : ''}`}>
      <span className="logo__mark" aria-hidden>
        <Zap size={plain ? 24 : 18} strokeWidth={2} fill="currentColor" />
      </span>
      <span>VoltPark</span>
    </span>
  )
}

/** Point sur "Ma charge" pendant une charge (orange si le demarrage est en attente). */
function ChargingDot() {
  const { current } = useCharge()
  if (!current) return null
  return (
    <span
      className={`nav-dot ${current.status === 'PENDING_START' ? 'nav-dot--pending' : ''}`}
      aria-label={current.status === 'ACTIVE' ? 'charge en cours' : 'démarrage en attente'}
    />
  )
}

/**
 * Barre laterale. Sur l'ecran d'accueil (aucun compte choisi), la navigation est affichee
 * sans liens : elle devient active une fois le compte choisi.
 */
export function Sidebar({ inactive = false }: { inactive?: boolean }) {
  const { driver } = useDriver()
  const mapTo = driver ? '/' : '/carte'
  return (
    <aside className="sidebar">
      <Logo dark />
      <nav className="sidebar__nav" aria-label="Navigation principale">
        {NAV.map(({ to, label, icon: Icon, end }) => {
          const target = to === '/' ? mapTo : to
          return inactive ? (
            <span key={to} className={`nav-item nav-item--static ${to === '/' ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={ICON_STROKE} aria-hidden />
              <span>{label}</span>
            </span>
          ) : (
            <NavLink key={to} to={target} end={end} className="nav-item">
              <Icon size={18} strokeWidth={ICON_STROKE} aria-hidden />
              <span>{label}</span>
              {to === '/charge' && <ChargingDot />}
            </NavLink>
          )
        })}
      </nav>
      <div className="sidebar__bottom">
        {inactive ? (
          <span className="nav-item nav-item--static">
            <Settings size={18} strokeWidth={ICON_STROKE} aria-hidden />
            <span>Paramètres</span>
          </span>
        ) : (
          <>
            <NavLink to="/accueil" className="nav-item">
              <Globe size={18} strokeWidth={ICON_STROKE} aria-hidden />
              <span>Présentation</span>
            </NavLink>
            <NavLink to="/parametres" className="nav-item">
              <Settings size={18} strokeWidth={ICON_STROKE} aria-hidden />
              <span>Paramètres</span>
            </NavLink>
          </>
        )}
      </div>
    </aside>
  )
}

function SearchField() {
  const { query, setQuery } = useSearch()
  const { driver } = useDriver()
  const navigate = useNavigate()
  const location = useLocation()
  const mapPath = driver ? '/' : '/carte'
  return (
    <label className="search">
      <Search size={18} strokeWidth={ICON_STROKE} aria-hidden />
      <span className="visually-hidden">Rechercher une station</span>
      <input
        type="search"
        placeholder="Rechercher une station…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          if (location.pathname !== '/' && location.pathname !== '/carte') navigate(mapPath)
        }}
      />
    </label>
  )
}

function TopBar() {
  const { pathname } = useLocation()
  const meta = pageMeta(pathname)
  return (
    <header className="topbar">
      <div className="topbar__title">
        <h1>{meta.title}</h1>
        <p>{meta.subtitle}</p>
      </div>
      <SearchField />
      <div className="topbar__actions">
        <NotificationBell />
        <DriverMenu />
      </div>
    </header>
  )
}

/** Mobile : logo, notifications et compte en haut ; onglets en bas. */
function MobileHeader() {
  return (
    <header className="mobile-header">
      <Logo plain />
      <NotificationBell />
      <DriverMenu compact />
    </header>
  )
}

function TabBar() {
  const { pathname } = useLocation()
  const { driver } = useDriver()
  const mapTo = driver ? '/' : '/carte'
  return (
    <nav className="tabbar" aria-label="Onglets">
      {TABS.map(({ to, label, icon: Icon, match }) => {
        const target = to === '/' ? mapTo : to
        const active = to === '/' ? pathname === '/' || pathname === '/carte' : match(pathname)
        return (
          <NavLink key={to} to={target} className={`tabbar__item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
            <span className="tabbar__icon">
              <Icon size={22} strokeWidth={active ? 2.25 : ICON_STROKE} aria-hidden />
              {to === '/charge' && <ChargingDot />}
            </span>
            <span>{label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  const { driver, selectedId, loading } = useDriver()
  const { current } = useCharge()
  // premiere visite sur '/' sans compte : page d'accueil ; '/carte' reste accessible en consultation
  if (pathname === '/' && (selectedId == null || (!loading && !driver))) return <WelcomePage />

  return (
    <div className={`app ${current ? 'app--charging' : ''}`}>
      <Sidebar />
      <div className="app__main">
        <TopBar />
        <MobileHeader />
        <ChargeBar />
        <main className="content">
          <Outlet />
        </main>
      </div>
      <TabBar />
    </div>
  )
}
