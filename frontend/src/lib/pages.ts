/** Titre et phrase d'aide de chaque page (barre du haut sur ordinateur, en-tete de page sur mobile). */
export interface PageMeta {
  title: string
  subtitle: string
}

const PAGES: Array<[RegExp, PageMeta]> = [
  [/^\/$/, { title: 'Tableau de bord', subtitle: 'Stations, bornes et services de recharge en Tunisie' }],
  [/^\/carte/, { title: 'Tableau de bord', subtitle: 'Stations, bornes et services de recharge en Tunisie' }],
  [/^\/charge\/terminee/, { title: 'Charge terminée', subtitle: 'Le récapitulatif de votre charge et sa facture' }],
  [/^\/charge/, { title: 'Ma charge', subtitle: 'Suivez votre charge en temps réel' }],
  [/^\/reservations/, { title: 'Réservations', subtitle: 'Planifiez et gérez vos créneaux de recharge' }],
  [/^\/factures\/.+/, { title: 'Facture', subtitle: 'Le détail d’une charge : énergie, tarifs et frais d’occupation' }],
  [/^\/historique/, { title: 'Historique et factures', subtitle: 'Consultez toutes les sessions et factures' }],
  [/^\/parametres/, { title: 'Paramètres', subtitle: 'Services de la plateforme, tarification et connexion API' }],
]

export function pageMeta(pathname: string): PageMeta {
  return PAGES.find(([pattern]) => pattern.test(pathname))?.[1] ?? { title: 'VoltPark', subtitle: '' }
}
