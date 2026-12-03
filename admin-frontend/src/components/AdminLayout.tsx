import { useState } from 'react'
import {
  Activity,
  Bolt,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Menu,
  UsersRound,
  X,
  Zap,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

const navigation = [
  { label: 'Vue générale', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Conducteurs', path: '/drivers', icon: UsersRound },
  { label: 'Stations & bornes', path: '/stations', icon: Zap },
  { label: 'Facturation', path: '/billing', icon: FileText },
]

const pageInfo: Record<string, { title: string; section: string }> = {
  '/dashboard': { title: 'Vue générale', section: 'TABLEAU DE BORD' },
  '/drivers': { title: 'Conducteurs', section: 'GESTION DU RÉSEAU' },
  '/stations': { title: 'Stations & bornes', section: 'GESTION DU RÉSEAU' },
  '/billing': { title: 'Facturation', section: 'FINANCES' },
}

export function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const currentPage = pageInfo[location.pathname] ?? pageInfo['/dashboard']

  return (
    <div className="admin-shell">
      {menuOpen && <button className="mobile-scrim" aria-label="Fermer le menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Bolt size={21} fill="currentColor" /></div>
          <div className="brand-copy"><strong>VoltPark</strong><span>CONSOLE ADMIN</span></div>
          <button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu">
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-caption">ESPACE DE TRAVAIL</div>
        <nav className="side-nav" aria-label="Navigation principale">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {location.pathname === path && <ChevronRight className="nav-chevron" size={15} />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="network-status"><span className="status-dot" />Réseau VoltPark</div>
          <div className="admin-profile">
            <div className="avatar">VP</div>
            <div><strong>Administration</strong><span>Console réseau</span></div>
            <Activity size={16} className="profile-activity" />
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="icon-button menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu">
            <Menu size={20} />
          </button>
          <div className="breadcrumb"><span>VoltPark</span><ChevronRight size={14} /><strong>{currentPage.title}</strong></div>
          <div className="topbar-right">
            <span className="live-indicator"><span className="status-dot" />Système opérationnel</span>
            <div className="topbar-avatar">VP</div>
          </div>
        </header>
        <main className="workspace">
          <div className="route-kicker">{currentPage.section}</div>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
