import { useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, Check, ChevronRight, History, UserPlus, Users } from 'lucide-react'
import { API_BASE_URL } from '../api/client'
import { DriverForm } from '../components/DriverForm'
import { CardSkeleton, ErrorBanner, ICON_STROKE, PageHeader, Pill } from '../components/ui'
import { initials } from '../lib/format'
import { pageMeta } from '../lib/pages'
import { useDriver } from '../state/DriverContext'

/** Parametres / Profil : le compte courant, ses raccourcis, le choix d'un autre compte et la creation. */
export function SettingsPage() {
  const { drivers, driver, selectDriver, loading, error, reload } = useDriver()
  const [creating, setCreating] = useState(false)

  return (
    <>
      <PageHeader title="Profil" subtitle={pageMeta('/parametres').subtitle} />
      <div className="settings">
        <section className="card card--padded settings__me" aria-label="Mon compte">
          <span className="avatar">{initials(driver?.name)}</span>
          <div>
            <h2>{driver?.name}</h2>
            <p className="muted">
              {driver?.email} · badge {driver?.badgeId}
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
          </ul>
        </section>

        <section className="card card--padded" aria-labelledby="accounts-title">
          <h2 className="card__title" id="accounts-title">
            <Users size={20} strokeWidth={ICON_STROKE} aria-hidden /> Comptes de démonstration
          </h2>
          {error && (
            <ErrorBanner
              error={error}
              title="Impossible de charger les comptes"
              actions={<button type="button" className="btn btn--ghost btn--small" onClick={reload}>Réessayer</button>}
            />
          )}
          {loading ? (
            <CardSkeleton />
          ) : (
            <ul className="settings__accounts">
              {drivers.map((d) => {
                const active = d.id === driver?.id
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      className={`account-row ${active ? 'is-selected' : ''}`}
                      onClick={() => selectDriver(d.id ?? null)}
                      aria-pressed={active}
                    >
                      <span className="avatar avatar--soft avatar--small">{initials(d.name)}</span>
                      <span className="account-row__text">
                        <strong>{d.name}</strong>
                        <span className="muted">
                          {d.email} · <span className="account-row__badge">badge {d.badgeId}</span>
                        </span>
                      </span>
                      {active && (
                        <Pill tone="accent" small icon={<Check size={13} strokeWidth={2.5} aria-hidden />}>
                          Compte actuel
                        </Pill>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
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
                Le badge doit être autorisé par les bornes (TAG-001, TAG-002 ou TAG-003 dans les données de démonstration) pour
                pouvoir charger.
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
