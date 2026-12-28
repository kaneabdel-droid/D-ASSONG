import type { ReferentielOngCode } from './referentiels-ong'
import type { BulletinPaie, PersonnelMembre } from './types'

export interface ReglePaiePays {
  code: ReferentielOngCode
  nom: string
  devise: string
  organismeSocial: string
  tauxSalariePct: number
  tauxPatronalPct: number
  tauxImpotMoyenPct: number
  compteSalaire: string
  compteChargesSoc: string
  compteNetAPayer: string
  compteOrgSociaux: string
  compteImpot: string
}

export const REGLES_PAIE_ONG: Record<ReferentielOngCode, ReglePaiePays> = {
  OHADA: {
    code: 'OHADA',
    nom: 'Espace OHADA (SYCEBNL)',
    devise: 'FCFA',
    organismeSocial: 'IPRES / CSS / CNSS',
    tauxSalariePct: 5.6,
    tauxPatronalPct: 14.0,
    tauxImpotMoyenPct: 8.0,
    compteSalaire: '661',
    compteChargesSoc: '664',
    compteNetAPayer: '421',
    compteOrgSociaux: '431',
    compteImpot: '447',
  },
  MA: {
    code: 'MA',
    nom: 'Maroc (CGNC / CNSS & AMO)',
    devise: 'MAD',
    organismeSocial: 'CNSS & AMO Maroc',
    tauxSalariePct: 6.74,
    tauxPatronalPct: 20.5,
    tauxImpotMoyenPct: 10.0,
    compteSalaire: '6171',
    compteChargesSoc: '6174',
    compteNetAPayer: '4432',
    compteOrgSociaux: '4441',
    compteImpot: '4452',
  },
  MR: {
    code: 'MR',
    nom: 'Mauritanie (PCM / CNSS & CNAM)',
    devise: 'MRU',
    organismeSocial: 'CNSS & CNAM Mauritanie',
    tauxSalariePct: 5.0,
    tauxPatronalPct: 17.0,
    tauxImpotMoyenPct: 8.5,
    compteSalaire: '6610',
    compteChargesSoc: '6640',
    compteNetAPayer: '4210',
    compteOrgSociaux: '4310',
    compteImpot: '4470',
  },
  NG: {
    code: 'NG',
    nom: 'Nigéria (IPSAS / Pension & PAYE)',
    devise: 'NGN',
    organismeSocial: 'PenCom & NHF Nigeria',
    tauxSalariePct: 10.5,
    tauxPatronalPct: 10.0,
    tauxImpotMoyenPct: 9.0,
    compteSalaire: '5300',
    compteChargesSoc: '5310',
    compteNetAPayer: '2100',
    compteOrgSociaux: '2120',
    compteImpot: '2130',
  },
  GH: {
    code: 'GH',
    nom: 'Ghana (IPSAS / SSNIT & PAYE)',
    devise: 'GHS',
    organismeSocial: 'SSNIT Ghana',
    tauxSalariePct: 5.5,
    tauxPatronalPct: 13.0,
    tauxImpotMoyenPct: 9.5,
    compteSalaire: '5300',
    compteChargesSoc: '5310',
    compteNetAPayer: '2100',
    compteOrgSociaux: '2120',
    compteImpot: '2130',
  },
}

export function calculerBulletinPaie(
  membre: PersonnelMembre,
  periode: string,
  referentiel: ReferentielOngCode,
  primes = 0
): BulletinPaie {
  const regle = REGLES_PAIE_ONG[referentiel]
  const brutTotal = Math.max(0, Number(membre.salaire_brut) + Number(primes))
  const cotisation_salariale = membre.type_contrat === 'Volontaire' || membre.type_contrat === 'Stage'
    ? 0
    : Math.round((brutTotal * regle.tauxSalariePct) / 100)
  const cotisation_patronale = membre.type_contrat === 'Volontaire' || membre.type_contrat === 'Stage'
    ? 0
    : Math.round((brutTotal * regle.tauxPatronalPct) / 100)
  const baseImposable = Math.max(0, brutTotal - cotisation_salariale)
  const impot_revenu = membre.type_contrat === 'Volontaire' || membre.type_contrat === 'Stage'
    ? 0
    : Math.round((baseImposable * regle.tauxImpotMoyenPct) / 100)
  const net_a_payer = Math.max(0, brutTotal - cotisation_salariale - impot_revenu)

  return {
    id: `bul-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    personnel_id: membre.id,
    periode,
    referentiel,
    salaire_brut: membre.salaire_brut,
    primes,
    cotisation_salariale,
    impot_revenu,
    cotisation_patronale,
    net_a_payer,
    date_edition: new Date().toISOString().slice(0, 10),
  }
}

