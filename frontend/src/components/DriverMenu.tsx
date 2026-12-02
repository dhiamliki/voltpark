import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, ChevronDown, Globe, History, LogOut, Settings } from 'lucide-react'
import { initials } from '../lib/format'
import { useDriver } from '../state/DriverContext'
import { ICON_STROKE } from './ui'

/** Avatar du compte (initiales) : nom et badge, Reservations, Historique, Parametres et deconnexion. */
export function DriverMenu({ compact = false }: { compact?: boolean }) {
  const { driver, selectDriver } = useDriver()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const items = [
    { to: '/reservations', label: 'Réservations', icon: CalendarDays },
    { to: '/historique', label: 'Historique et factures', icon: History },
    { to: '/parametres', label: 'Paramètres', icon: Settings },
    { to: '/accueil', label: 'Présentation', icon: Globe },
  ]

  if (!driver) {
    return (
      <Link to="/parametres" className="btn btn--primary btn--small">
        {compact ? 'Compte' : 'Connexion / Compte'}
      </Link>
    )
  }

  return (
    <div className="driver-menu" ref={ref}>
      <button
        type="button"
        className="driver-menu__button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={driver ? `Compte : ${driver.name}` : 'Compte'}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={`avatar ${compact ? 'avatar--small' : ''}`}>{initials(driver?.name)}</span>
        {!compact && <ChevronDown size={18} strokeWidth={ICON_STROKE} aria-hidden />}
      </button>
      {open && (
        <div className="popover driver-menu__panel" role="menu">
          <div className="driver-menu__who">
            <span className="avatar avatar--small">{initials(driver?.name)}</span>
            <span>
              <strong>{driver?.name}</strong>
              <span className="muted">Badge {driver?.badgeId}</span>
            </span>
          </div>
          {items.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} role="menuitem" className="driver-menu__item" onClick={() => setOpen(false)}>
              <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden /> {label}
            </Link>
          ))}
          <button
            type="button"
            role="menuitem"
            className="driver-menu__item"
            onClick={() => {
              setOpen(false)
              selectDriver(null)
            }}
          >
            <LogOut size={16} strokeWidth={ICON_STROKE} aria-hidden /> Se déconnecter
          </button>
        </div>
      )}
    </div>
  )
}
