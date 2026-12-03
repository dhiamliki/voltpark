import type { ReactNode } from 'react'
import type { ApiError } from '../api/client'
import { useDriver } from '../state/DriverContext'
import { Banner } from './ui'

export type StartErrorKind = 'badge' | 'charger' | 'gateway' | 'other'

/** Titre, conseil et type de refus au demarrage (403 badge refuse, 409 borne occupee ou reservee...). */
export function startErrorTitle(error: ApiError): { title: string; hint?: string; replaceMessage?: boolean; kind: StartErrorKind } {
  if (error.status === 403 || error.errorCode === 'BADGE_REFUSED') {
    return { kind: 'badge', title: 'Badge refusé', hint: 'Ce badge n’est pas autorisé sur les bornes. Sélectionnez un autre badge dans Paramètres.' }
  }
  if (error.errorCode === 'CHARGER_OCCUPIED') {
    return { kind: 'charger', title: 'Borne occupée', hint: 'Choisissez une autre borne de la station, ou une autre station.' }
  }
  if (error.errorCode === 'CHARGER_RESERVED') {
    return { kind: 'charger', title: 'Borne réservée', hint: 'Choisissez une autre borne, ou réservez un créneau plus tard.' }
  }
  if (error.errorCode === 'CHARGER_OUT_OF_SERVICE') {
    return { kind: 'charger', title: 'Borne hors service', hint: 'Choisissez une autre borne de la station.' }
  }
  if (error.status === 409) {
    return { kind: 'other', title: 'Démarrage impossible' }
  }
  if (error.status === 502 || error.status === 503) {
    return {
      kind: 'gateway',
      title: 'Passerelle des bornes injoignable',
      hint: 'La session reste en attente. Réessayez dans un instant.',
      replaceMessage: true,
    }
  }
  return { kind: 'other', title: 'Le démarrage a échoué' }
}

export function StartErrorBanner({ error, actions }: { error: ApiError | null; actions?: ReactNode }) {
  if (!error) return null
  const { title, hint, replaceMessage } = startErrorTitle(error)
  return (
    <Banner tone="danger" title={title} requestId={error.requestId} actions={actions}>
      {replaceMessage ? hint : error.message}
      {hint && !replaceMessage && <> {hint}</>}
    </Banner>
  )
}

/** Les actions personnelles nécessitent un conducteur sélectionné. */
export function RequireDriver({ children }: { children: (driverId: number) => ReactNode }) {
  const { driver } = useDriver()
  if (driver?.id == null) {
    return (
      <Banner tone="warning" title="Compte conducteur requis">
        Sélectionnez ou créez un compte conducteur dans les paramètres pour accéder à cette fonctionnalité.
      </Banner>
    )
  }
  return <>{children(driver.id)}</>
}
