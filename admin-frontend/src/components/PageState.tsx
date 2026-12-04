import { AlertCircle } from 'lucide-react'

/** Chargement : la bande d'indicateurs puis les lignes du tableau, a leur place. */
export function LoadingState() {
  return (
    <div role="status">
      <span className="visually-hidden">Chargement des données…</span>
      <div className="metrics" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div className="metric" key={i}><span className="skeleton skeleton-label" /><span className="skeleton skeleton-value" /></div>
        ))}
      </div>
      <div aria-hidden>
        {[70, 55, 80, 62, 48, 74].map((width) => (
          <div className="skeleton-row" key={width}><span className="skeleton" style={{ width: `${width}%` }} /><span className="skeleton" /><span className="skeleton" /></div>
        ))}
      </div>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="error-state" role="alert">
      <AlertCircle size={18} aria-hidden />
      <div>
        <strong>Impossible de charger les données</strong>
        <p>{message}</p>
        <button className="button button-secondary" onClick={onRetry}>Réessayer</button>
      </div>
    </div>
  )
}
