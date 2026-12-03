import { useNavigate } from 'react-router'
import { CircleX } from 'lucide-react'
import type { Driver } from '../api/voltpark'
import { initials } from '../lib/format'
import { useDriver } from '../state/DriverContext'
import { Pill } from './ui'

/** Badges des comptes de demonstration (voir DataInitializer de session-service). */
const DEMO_BADGES = ['TAG-001', 'TAG-002', 'TAG-003', 'TAG-004', 'TAG-005']
/** Badge actif dans session-service mais revoque sur les bornes (inactif dans charger-db). */
const REVOKED_BADGE = 'TAG-005'

function refusal(driver: Driver): string | null {
  if (driver.blocked) return 'Compte démo · compte bloqué par l’administration'
  if (driver.badgeActive === false) return 'Compte démo · badge désactivé'
  if (driver.badgeId === REVOKED_BADGE) return 'Compte démo · badge révoqué sur la borne'
  return null
}

/** Comptes de demonstration sur l'accueil : un clic choisit le compte et ouvre la carte. */
export function DemoAccounts() {
  const { drivers, selectedId, selectDriver } = useDriver()
  const navigate = useNavigate()
  const accounts = drivers.filter((d) => d.badgeId && DEMO_BADGES.includes(d.badgeId))
  if (accounts.length === 0) return null

  return (
    <section className="demo-accounts" aria-labelledby="demo-accounts-title">
      <h2 id="demo-accounts-title">Comptes de démonstration</h2>
      <p className="muted">Pas de mot de passe : choisissez un compte pour ouvrir la carte.</p>
      <ul className="demo-accounts__list">
        {accounts.map((d) => {
          const reason = refusal(d)
          return (
            <li key={d.id}>
              <button
                type="button"
                className={`card account-card ${d.id === selectedId ? 'is-selected' : ''}`}
                onClick={() => {
                  selectDriver(d.id ?? null)
                  navigate('/carte')
                }}
              >
                <span className="avatar avatar--soft">{initials(d.name)}</span>
                <span className="account-card__text">
                  <strong>{d.name}</strong>
                  <span className="muted">Badge {d.badgeId}</span>
                  {reason ? (
                    <Pill tone="danger" icon={<CircleX size={14} strokeWidth={2} aria-hidden />}>
                      {reason}
                    </Pill>
                  ) : (
                    <Pill tone="accent" dot>
                      Compte démo · actif
                    </Pill>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
