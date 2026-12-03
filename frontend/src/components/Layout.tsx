import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { CalendarDays, Clock, FileText, Globe, History, Map as MapIcon, Search, Settings, Zap } from 'lucide-react'
import { pageMeta } from '../lib/pages'
import { currentTariffPeriod } from '../lib/tariff'
import { useCharge } from '../state/ChargeContext'
import { useSearch } from '../state/SearchContext'
import { ChargeBar } from './ChargeBar'
import { NotificationBell } from './NotificationBell'
import { ICON_STROKE } from './ui'

/** Le parcours principal : tableau de bord des stations, charge en direct, reservations et factures. */
const NAV = [
  { to: '/carte', label: 'Stations & Carte', icon: MapIcon, end: true },
  { to: '/charge', label: 'Ma charge', icon: Zap },
  { to: '/reservations', label: 'Réservations', icon: CalendarDays },
  { to: '/historique', label: 'Historique et factures', icon: History },
]

/** Onglets du bas sur mobile. */
const TABS = [
  { to: '/carte', label: 'Stations', icon: MapIcon, match: (p: string) => p === '/carte' },
  { to: '/charge', label: 'Ma charge', icon: Zap, match: (p: string) => p.startsWith('/charge') },
  { to: '/historique', label: 'Factures', icon: FileText, match: (p: string) => p.startsWith('/historique') || p.startsWith('/factures') },
  { to: '/parametres', label: 'Paramètres', icon: Settings, match: (p: string) => p.startsWith('/parametres') },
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

export function Sidebar() {
  return (
    <aside className="sidebar">
      <Logo dark />
      <nav className="sidebar__nav" aria-label="Navigation principale">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="nav-item">
            <Icon size={18} strokeWidth={ICON_STROKE} aria-hidden />
            <span>{label}</span>
            {to === '/charge' && <ChargingDot />}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar__bottom">
        <NavLink to="/accueil" className="nav-item">
          <Globe size={18} strokeWidth={ICON_STROKE} aria-hidden />
          <span>Présentation</span>
        </NavLink>
        <NavLink to="/parametres" className="nav-item">
          <Settings size={18} strokeWidth={ICON_STROKE} aria-hidden />
          <span>Paramètres</span>
        </NavLink>
      </div>
    </aside>
  )
}

function SearchField() {
  const { query, setQuery } = useSearch()
  const navigate = useNavigate()
  const location = useLocation()
  return (
    <label className="search">
      <Search size={18} strokeWidth={ICON_STROKE} aria-hidden />
      <span className="visually-hidden">Rechercher une station</span>
      <input
        type="search"
        placeholder="Rechercher une station, ville ou opérateur…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          if (location.pathname !== '/carte') navigate('/carte')
        }}
      />
    </label>
  )
}

function TariffBadge() {
  const period = currentTariffPeriod()
  return (
    <span
      className={`tariff-pill ${period.isPeak ? 'tariff-pill--peak' : 'tariff-pill--offpeak'}`}
      title={`${period.label} (${period.window}, heure de Tunis)`}
    >
      <Clock size={14} strokeWidth={ICON_STROKE} aria-hidden />
      <strong>{period.code}</strong>
      <span aria-hidden>·</span>
      <span className="tariff-pill__detail">{period.label}</span>
    </span>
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
        <TariffBadge />
        <NotificationBell />
      </div>
    </header>
  )
}

/** Mobile : logo, tarif actif et notifications en haut ; onglets en bas. */
function MobileHeader() {
  return (
    <header className="mobile-header">
      <Logo plain />
      <TariffBadge />
      <NotificationBell />
    </header>
  )
}

function TabBar() {
  const { pathname } = useLocation()
  return (
    <nav className="tabbar" aria-label="Onglets">
      {TABS.map(({ to, label, icon: Icon, match }) => {
        const active = match(pathname)
        return (
          <NavLink key={to} to={to} className={`tabbar__item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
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
  const { current } = useCharge()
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
