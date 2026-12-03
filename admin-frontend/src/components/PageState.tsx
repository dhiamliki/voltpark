import { AlertCircle, LoaderCircle } from 'lucide-react'

export function LoadingState() {
  return (
    <div className="page-state" role="status">
      <LoaderCircle className="spin" size={24} />
      <span>Chargement des données…</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="page-state error-state" role="alert">
      <AlertCircle size={24} />
      <div>
        <strong>Impossible de charger les données</strong>
        <p>{message}</p>
        <button className="button button-secondary" onClick={onRetry}>Réessayer</button>
      </div>
    </div>
  )
}
