import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Check, CircleX, UserPlus } from 'lucide-react'
import { DriverForm } from '../components/DriverForm'
import { WelcomeScene } from '../components/Illustrations'
import { Logo, Sidebar } from '../components/Layout'
import { CardSkeleton, ErrorBanner, ICON_STROKE, Pill } from '../components/ui'
import { initials } from '../lib/format'
import { useDriver } from '../state/DriverContext'

/** Badge de demonstration refuse par les bornes (donnees de demo, voir DataInitializer). */
const BLOCKED_BADGE = 'TAG-BLOCKED'

/**
 * Premier ecran quand aucun compte n'est choisi (il n'y a pas d'authentification) :
 * les comptes de demonstration en cartes 2 x 2 (le dernier utilise est marque), la creation
 * d'un compte, et une illustration en bas.
 */
export function WelcomePage() {
  const { drivers, loading, error, reload, selectDriver, lastId } = useDriver()
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  // un compte choisi ouvre toujours la carte (pas la page d'un autre compte)
  const choose = (id: number | null) => {
    selectDriver(id)
    navigate('/', { replace: true })
  }

  return (
    <div className="welcome">
      <Sidebar inactive />
      <main className="welcome__main">
        <div className="welcome__content">
          <span className="welcome__logo">
            <Logo plain />
          </span>
          <h1>Bienvenue sur VoltPark</h1>
          <p className="welcome__lead">Choisissez un compte pour continuer</p>

          {error && (
            <ErrorBanner
              error={error}
              title="Impossible de charger les comptes"
              actions={<button type="button" className="btn btn--ghost btn--small" onClick={reload}>Réessayer</button>}
            />
          )}
          {loading ? (
            <CardSkeleton lines={3} />
          ) : (
            <ul className="welcome__accounts" aria-label="Comptes de démonstration">
              {drivers.map((d) => {
                const blocked = d.badgeId === BLOCKED_BADGE
                const selected = d.id === lastId
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      className={`account-card ${selected ? 'is-selected' : ''}`}
                      onClick={() => choose(d.id ?? null)}
                      aria-describedby={`account-${d.id}-state`}
                    >
                      {selected && (
                        <span className="account-card__check" aria-label="Dernier compte utilisé">
                          <Check size={14} strokeWidth={3} />
                        </span>
                      )}
                      <span className="avatar avatar--soft account-card__avatar">{initials(d.name)}</span>
                      <span className="account-card__text">
                        <strong>{d.name}</strong>
                        <span className="account-card__email">{d.email}</span>
                        <span id={`account-${d.id}-state`}>
                          {blocked ? (
                            <Pill tone="danger" icon={<CircleX size={14} strokeWidth={2} aria-hidden />}>
                              Compte démo · badge bloqué
                            </Pill>
                          ) : (
                            <Pill tone="accent" dot>
                              Actif
                            </Pill>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {creating ? (
            <section className="card card--padded welcome__form" aria-label="Nouveau compte">
              <DriverForm
                onCreated={() => {
                  setCreating(false)
                  navigate('/', { replace: true })
                }}
                onCancel={() => setCreating(false)}
              />
            </section>
          ) : (
            <button type="button" className="link-button welcome__create" onClick={() => setCreating(true)}>
              <UserPlus size={16} strokeWidth={ICON_STROKE} aria-hidden /> Créer un compte
            </button>
          )}
          <p className="welcome__note">Démonstration : pas de mot de passe. Les bornes sont réelles, leur disponibilité est simulée.</p>
        </div>
        <div className="welcome__scene">
          <WelcomeScene />
        </div>
      </main>
    </div>
  )
}
