import type { ReactNode } from 'react'

/** Barre de titre de la page, avec son action principale s'il y en a une. */
export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {action}
    </header>
  )
}
