import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="not-found">
      <strong>404</strong>
      <h1>Page introuvable</h1>
      <p className="muted">La page demandée n’existe pas dans la console.</p>
      <Link to="/dashboard" className="button button-primary">Retour au tableau de bord</Link>
    </div>
  )
}
