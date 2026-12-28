export type LicensePlanId = 'annuelle' | 'illimitee'

export interface LicensePlan {
  id: LicensePlanId
  nom: string
  prixFcfa: number
  dureeLabel: string
  description: string
  avantages: string[]
  badge?: string
}

export const DASSONG_PLANS: Record<LicensePlanId, LicensePlan> = {
  annuelle: {
    id: 'annuelle',
    nom: 'Licence Annuelle',
    prixFcfa: 100000,
    dureeLabel: '100 000 FCFA / an',
    description: 'Idéal pour les associations et ONG en démarrage ou sur financement annuel.',
    avantages: [
      'Tous les modules D-ASSONG (Projets, Subventions, Budgets, Demandes de fonds, Marchés & Appels d’offres)',
      'Comptabilité & Liasses Complètes 5 pages (OHADA SYCEBNL Normal & SMT, Maroc, Mauritanie, Nigéria, Ghana)',
      'Registre Donateurs, Dotations & Dons, Créances & Dettes, Stocks & Kits, Personnel (RH)',
      'Suivi-Évaluation (S&E), Ratios financiers, Statistiques & Rapports d’activités PDF',
      'Mode 100 % Local Hors-Ligne + Sauvegarde chiffrée AES-256-GCM + Support 12 mois',
    ],
  },
  illimitee: {
    id: 'illimitee',
    nom: 'Licence Illimitée (À vie)',
    prixFcfa: 500000,
    dureeLabel: '500 000 FCFA (paiement unique)',
    badge: 'Recommandée — Zéro renouvellement',
    description: 'Acquisition définitive sans abonnement récurrent pour ONG établies, fondations et réseaux.',
    avantages: [
      'Licence perpétuelle sans aucun renouvellement annuel',
      'Multi-postes, multi-projets, Personnel RH, Stocks, Marchés & Registre Donateurs illimités',
      'Liasses financières complètes multi-pays + Rapports Bailleurs & Ratios PDF',
      'Clé cryptographique ECDSA P-256 dédiée à votre organisation',
      'Mises à jour mineures et support prioritaire DembaSolution',
    ],
  },
}

export function formatFcfa(montant: number): string {
  return `${Math.round(montant).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`
}
