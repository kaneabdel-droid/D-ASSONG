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
      'Tous les modules D-ASSONG (Projets, Subventions, Budgets, Demandes de fonds)',
      'Comptabilité & États Financiers SYCEBNL (Système Normal & SMT)',
      'Gestion des Activités, Bénéficiaires, Dons & Investissements',
      'Mode Local / Hors-ligne + Synchronisation Cloud Demba',
      'Mises à jour et support DembaSolution inclus pendant 12 mois',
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
      'Multi-postes & multi-projets illimités',
      'Liasses SYCEBNL complètes (Normal & SMT) + Rapports Bailleurs PDF',
      'Clé cryptographique ECDSA P-256 dédiée à votre organisation',
      'Mises à jour mineures et support prioritaire DembaSolution',
    ],
  },
}

export function formatFcfa(montant: number): string {
  return `${Math.round(montant).toLocaleString('fr-FR')} FCFA`
}

