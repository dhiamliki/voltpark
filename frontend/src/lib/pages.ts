/** Titre de chaque page (barre du haut sur ordinateur, en-tete de page sur mobile). */
export interface PageMeta {
  title: string
}

const PAGES: Array<[RegExp, PageMeta]> = [
  [/^\/$/, { title: 'Tableau de bord' }],
  [/^\/carte/, { title: 'Tableau de bord' }],
  [/^\/charge\/terminee/, { title: 'Charge terminée' }],
  [/^\/charge/, { title: 'Ma charge' }],
  [/^\/reservations/, { title: 'Réservations' }],
  [/^\/factures\/.+/, { title: 'Facture' }],
  [/^\/historique/, { title: 'Historique et factures' }],
  [/^\/parametres/, { title: 'Paramètres' }],
]

export function pageMeta(pathname: string): PageMeta {
  return PAGES.find(([pattern]) => pattern.test(pathname))?.[1] ?? { title: 'VoltPark' }
}
