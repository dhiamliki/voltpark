import { useMemo, useState, type FormEvent } from 'react'
import { BadgeCheck, Ban, Check, CirclePlus, CreditCard, Search, ShieldCheck, UserRoundPlus } from 'lucide-react'
import { createDriver, setBadgeActive, setDriverBlocked } from '../api/admin'
import { ResourceActions, ResourceDialog, type DialogState } from '../components/ResourceDialogs'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { counted, pluralize } from '../utils/plural'
import { useAdminOverview } from '../hooks/useAdminOverview'
import type { Driver } from '../types'
import { formatDate } from '../utils/format'

type DriverFilter = 'all' | 'active' | 'blocked' | 'badge-off'
type DriverForm = { name: string; email: string; phoneNumber: string }
const initialForm: DriverForm = { name: '', email: '', phoneNumber: '' }

export function DriversPage() {
  const { data, error, loading, reload } = useAdminOverview()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<DriverFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [busyDriver, setBusyDriver] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  const drivers = useMemo(() => {
    const list = data?.drivers ?? []
    const needle = query.trim().toLocaleLowerCase()
    return list.filter((driver) => {
      const matchesQuery = !needle || [driver.name, driver.email, driver.badgeId].some((value) => value.toLocaleLowerCase().includes(needle))
      const matchesFilter = filter === 'all'
        || (filter === 'active' && !driver.blocked)
        || (filter === 'blocked' && driver.blocked)
        || (filter === 'badge-off' && !driver.badgeActive)
      return matchesQuery && matchesFilter
    })
  }, [data?.drivers, filter, query])

  async function submitDriver(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFeedback(null)
    try {
      const created = await createDriver({
        name: form.name.trim(),
        email: form.email.trim(),
        ...(form.phoneNumber.trim() ? { phoneNumber: form.phoneNumber.trim() } : {}),
      })
      setFeedback({ kind: 'success', text: `${created.name} a été ajouté avec le tag ${created.badgeId}.` })
      setForm(initialForm)
      setDialogOpen(false)
      await reload()
    } catch (cause) {
      setFeedback({ kind: 'error', text: cause instanceof Error ? cause.message : 'La création a échoué.' })
    } finally {
      setSaving(false)
    }
  }

  async function updateDriver(driver: Driver, change: 'block' | 'badge') {
    setBusyDriver(driver.id)
    setFeedback(null)
    try {
      if (change === 'block') {
        await setDriverBlocked(driver.id, !driver.blocked)
        setFeedback({ kind: 'success', text: driver.blocked ? 'Le compte a été débloqué.' : 'Le compte est bloqué pour les nouvelles réservations et sessions.' })
      } else {
        await setBadgeActive(driver.id, !driver.badgeActive)
        setFeedback({ kind: 'success', text: driver.badgeActive ? 'Le tag a été désactivé.' : 'Le tag a été activé.' })
      }
      await reload()
    } catch (cause) {
      setFeedback({ kind: 'error', text: cause instanceof Error ? cause.message : 'La mise à jour a échoué.' })
    } finally {
      setBusyDriver(null)
    }
  }

  const blockedCount = data?.drivers.filter((driver) => driver.blocked).length ?? 0
  const badgeOffCount = data?.drivers.filter((driver) => !driver.badgeActive).length ?? 0

  return (
    <section>
      <PageHeader
        title="Gestion des conducteurs"
        description="Gérez les comptes, les accès au réseau et les tags RFID."
        action={<button className="button button-primary" onClick={() => setDialogOpen(true)}><UserRoundPlus size={17} />Nouveau conducteur</button>}
      />
      {feedback && <div className={`notice notice-${feedback.kind}`} role={feedback.kind === 'error' ? 'alert' : 'status'}>{feedback.text}<button className="notice-close" onClick={() => setFeedback(null)} aria-label="Fermer">×</button></div>}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="driver-summary">
            <div><UsersSummaryIcon /><span><strong>{data.drivers.length}</strong><small>{pluralize(data.drivers.length, 'Conducteur inscrit')}</small></span></div>
            <div><ShieldCheck size={19} /><span><strong>{blockedCount}</strong><small>{pluralize(blockedCount, 'Compte bloqué')}</small></span></div>
            <div><CreditCard size={19} /><span><strong>{badgeOffCount}</strong><small>{pluralize(badgeOffCount, 'Tag désactivé')}</small></span></div>
          </div>
          <article className="panel driver-panel">
            <div className="table-toolbar">
              <div><h2>Liste des conducteurs</h2><p>{counted(drivers.length, 'résultat')}</p></div>
              <div className="table-filters">
                <label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, e-mail ou tag…" /></label>
                <select aria-label="Filtrer les conducteurs" value={filter} onChange={(event) => setFilter(event.target.value as DriverFilter)}>
                  <option value="all">Tous les comptes</option>
                  <option value="active">Comptes actifs</option>
                  <option value="blocked">Comptes bloqués</option>
                  <option value="badge-off">Tags désactivés</option>
                </select>
              </div>
            </div>
            <div className="table-scroll">
              <table className="data-table driver-table">
                <thead><tr><th>Conducteur</th><th>Tag RFID</th><th>Compte</th><th>Tag</th><th>Ajouté le</th><th>Actions</th></tr></thead>
                <tbody>
                  {drivers.map((driver) => (
                    <tr key={driver.id}>
                      <td><div className="person-cell"><div className="person-avatar">{driver.name.slice(0, 1).toUpperCase()}</div><div><strong>{driver.name}</strong><span>{driver.email}</span></div></div></td>
                      <td><code className="tag-code">{driver.badgeId}</code></td>
                      <td><span className={`pill ${driver.blocked ? 'pill-danger' : 'pill-success'}`}>{driver.blocked ? 'Bloqué' : 'Actif'}</span></td>
                      <td><span className={`pill ${driver.badgeActive ? 'pill-success' : 'pill-warning'}`}>{driver.badgeActive ? 'Actif' : 'Désactivé'}</span></td>
                      <td className="muted-cell">{formatDate(driver.createdAt)}</td>
                      <td>
                        <div className="row-actions">
                          <button className={`button button-small ${driver.blocked ? 'button-secondary' : 'button-danger-soft'}`} disabled={busyDriver === driver.id} onClick={() => void updateDriver(driver, 'block')}>
                            {driver.blocked ? <ShieldCheck size={14} /> : <Ban size={14} />}{driver.blocked ? 'Débloquer' : 'Bloquer'}
                          </button>
                          <button className={`button button-small ${driver.badgeActive ? 'button-secondary' : 'button-success-soft'}`} disabled={busyDriver === driver.id} onClick={() => void updateDriver(driver, 'badge')}>
                            {driver.badgeActive ? <Ban size={14} /> : <BadgeCheck size={14} />}{driver.badgeActive ? 'Désactiver tag' : 'Activer tag'}
                          </button>
                          <ResourceActions
                            label={driver.name}
                            onEdit={() => setDialog({
                              kind: 'edit', resource: 'drivers', id: driver.id, title: driver.name,
                              // le conducteur se modifie en entier : nom et e-mail sont toujours envoyes
                              fixed: { name: driver.name, email: driver.email, phoneNumber: driver.phoneNumber },
                              fields: [
                                { name: 'name', label: 'Nom complet', value: driver.name, required: true },
                                { name: 'email', label: 'Adresse e-mail', value: driver.email, type: 'email', required: true },
                                { name: 'phoneNumber', label: 'Téléphone', value: driver.phoneNumber, type: 'tel' },
                              ],
                            })}
                            onDelete={() => setDialog({ kind: 'delete', resource: 'drivers', id: driver.id, title: driver.name })}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {drivers.length === 0 && <tr><td className="empty-cell" colSpan={6}>Aucun conducteur ne correspond à ces filtres.</td></tr>}
                </tbody>
              </table>
            </div>
          </article>
        </>
      )}

      {dialog && (
        <ResourceDialog
          state={dialog}
          onClose={() => setDialog(null)}
          onDone={(text) => { setDialog(null); setFeedback({ kind: 'success', text }); void reload() }}
        />
      )}
      {dialogOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialogOpen(false) }}>
          <form className="modal-card" onSubmit={(event) => void submitDriver(event)} aria-labelledby="create-driver-title">
            <div className="modal-heading"><div className="modal-icon"><CirclePlus size={20} /></div><button type="button" className="icon-button" onClick={() => setDialogOpen(false)} aria-label="Fermer">×</button></div>
            <h2 id="create-driver-title">Ajouter un conducteur</h2>
            <p className="muted">Un tag RFID unique sera attribué automatiquement à la création.</p>
            <label>Nom complet<input required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ex. Amira Ben Salem" /></label>
            <label>Adresse e-mail<input required type="email" maxLength={150} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="amira@exemple.tn" /></label>
            <label>Téléphone <span className="optional-label">facultatif</span><input type="tel" value={form.phoneNumber} onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })} placeholder="+216 20 000 000" /></label>
            <div className="tag-preview"><CreditCard size={17} /><span>Référence générée automatiquement</span><Check size={16} /></div>
            <div className="modal-actions"><button type="button" className="button button-secondary" disabled={saving} onClick={() => setDialogOpen(false)}>Annuler</button><button className="button button-primary" disabled={saving}>{saving ? 'Création…' : 'Créer le conducteur'}</button></div>
          </form>
        </div>
      )}
    </section>
  )
}

function UsersSummaryIcon() {
  return <UserRoundPlus size={19} />
}
