import type { ReactNode } from 'react'

type Props = {
  title: string
  description: string
  action?: ReactNode
}

export function PageHeader({ title, description, action }: Props) {
  return (
    <div className="page-header">
      <div>
        <p className="eyebrow">ESPACE ADMINISTRATEUR</p>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  )
}
