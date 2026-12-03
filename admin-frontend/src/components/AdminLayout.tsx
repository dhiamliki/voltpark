import { useState } from 'react'
import { FileText, LayoutDashboard, Menu, UsersRound, X, Zap } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const navigation = [
  { label: 'Vue générale', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Conducteurs', path: '/drivers', icon: UsersRound },
  { label: 'Stations & bornes', path: '/stations', icon: Zap },
  { label: 'Facturation', path: '/billing', icon: FileText },
]

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden><Zap size={18} strokeWidth={2} fill="currentColor" /></span>
      <span className="brand-copy"><strong>VoltPark</strong><span>Console admin</span></span>
    </div>
  )
}

export function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="admin-shell">
      {menuOpen && <button className="mobile-scrim" aria-label="Fermer le menu" tabIndex={-1} onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-head">
          <Brand />
          <button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu">
            <X size={20} />
          </button>
        </div>
        <nav className="side-nav" aria-label="Navigation principale">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={18} strokeWidth={1.75} aria-hidden />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-column">
        <div className="mobile-bar">
          <button className="icon-button" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu" aria-expanded={menuOpen}>
            <Menu size={20} />
          </button>
          <Brand />
        </div>
        <main className="workspace">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
