import { useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { deleteResource, updateResource, type Resource } from '../api/admin'

export type Field = {
  name: string
  label: string
  value: string | number | null
  type?: 'text' | 'number' | 'email' | 'tel'
  required?: boolean
  options?: { value: string; label: string }[]
}

/** Modification ou suppression demandee : ressource, identifiant, libelle affiche. */
export type DialogState =
  | { kind: 'edit'; resource: Resource; id: number | string; title: string; fields: Field[]; fixed?: Record<string, unknown> }
  | { kind: 'delete'; resource: Resource; id: number | string; title: string }

/** Fenetre de modification (champs) ou de confirmation ; l'erreur ProblemDetail reste affichee dedans. */
export function ResourceDialog({ state, onClose, onDone }: {
  state: DialogState
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(state.kind === 'edit' ? state.fields.map((f) => [f.name, f.value == null ? '' : String(f.value)]) : []),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const deleting = state.kind === 'delete'

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (state.kind === 'delete') {
        await deleteResource(state.resource, state.id)
      } else {
        // seuls les champs modifies sont envoyes (PATCH partiel)
        const body: Record<string, unknown> = { ...state.fixed }
        for (const field of state.fields) {
          const value = values[field.name].trim()
          if (value === '' || value === String(field.value ?? '')) continue
          body[field.name] = field.type === 'number' ? Number(value) : value
        }
        await updateResource(state.resource, state.id, body)
      }
      onDone(deleting ? `${state.title} : supprimé.` : `${state.title} : modifications enregistrées.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'L’opération a échoué.')
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <form className="modal-card" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title" onSubmit={(event) => void submit(event)}>
        <div className="modal-heading"><div className="modal-icon">{deleting ? <Trash2 size={20} /> : <Pencil size={20} />}</div><button type="button" className="icon-button" onClick={onClose} aria-label="Fermer">×</button></div>
        <h2 id="resource-dialog-title">{deleting ? `Supprimer ${state.title} ?` : `Modifier ${state.title}`}</h2>
        {deleting && <p className="muted">L’historique (sessions et factures) est conservé.</p>}
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        {state.kind === 'edit' && state.fields.map((field) => (
          <label key={field.name}>
            {field.label}
            {field.options ? (
              <select value={values[field.name]} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}>
                {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input type={field.type ?? 'text'} step="any" required={field.required} value={values[field.name]} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} />
            )}
          </label>
        ))}
        <div className="modal-actions">
          <button type="button" className="button button-secondary" disabled={busy} onClick={onClose}>Annuler</button>
          <button className={`button ${deleting ? 'button-danger-soft' : 'button-primary'}`} disabled={busy}>{busy ? 'En cours…' : deleting ? 'Confirmer la suppression' : 'Enregistrer'}</button>
        </div>
      </form>
    </div>
  )
}

/** Boutons Modifier / Supprimer d'une ligne. */
export function ResourceActions({ label, onEdit, onDelete }: { label: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <button type="button" className="button button-small button-secondary" aria-label={`Modifier ${label}`} title="Modifier" onClick={onEdit}><Pencil size={14} /></button>
      <button type="button" className="button button-small button-danger-soft" aria-label={`Supprimer ${label}`} title="Supprimer" onClick={onDelete}><Trash2 size={14} /></button>
    </>
  )
}
