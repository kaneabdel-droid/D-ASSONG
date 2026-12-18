export type ReferentielOngCode = 'OHADA' | 'MA' | 'MR' | 'NG' | 'GH'

export interface ReferentielOngConfig {
  code: ReferentielOngCode
  pays: string
  nomCourt: string
  norme: string
  autorite: string
  devise: string
  titreLiasse: string
  titreBilan: string
  titreResultat: string
  titreFlux: string
  titreAnnexe: string
  labelFondsPropres: string
  labelRessources: string
  labelEmplois: string
  labelResultat: string
  supportsSmt: boolean
}

export const REFERENTIELS_ONG: Record<ReferentielOngCode, ReferentielOngConfig> = {
  OHADA: {
    code: 'OHADA',
    pays: 'Espace OHADA (UEMOA / CEMAC)',
    nomCourt: 'OHADA (SYCEBNL)',
    norme: 'SYCEBNL — Système Comptable des Entités à But Non Lucratif',
    autorite: 'OHADA / DGID / DGI',
    devise: 'FCFA',
    titreLiasse: 'ÉTATS FINANCIERS NORMALISÉS SYCEBNL (OHADA)',
    titreBilan: 'BILAN SYCEBNL (ACTIF & PASSIF)',
    titreResultat: 'COMPTE DE RÉSULTAT EBNL (RESSOURCES & EMPLOIS)',
    titreFlux: 'TABLEAU DES FLUX DE TRÉSORERIE (TFT)',
    titreAnnexe: 'NOTES ANNEXES & FONDS DÉDIÉS',
    labelFondsPropres: 'Fonds associatifs et dotations sans droit de reprise',
    labelRessources: 'RESSOURCES (Produits associatifs & subventions)',
    labelEmplois: 'EMPLOIS (Charges de projets & fonctionnement)',
    labelResultat: 'EXCÉDENT / DÉFICIT DE L’EXERCICE',
    supportsSmt: true,
  },
  MA: {
    code: 'MA',
    pays: 'Royaume du Maroc',
    nomCourt: 'Maroc (PCGM Assoc.)',
    norme: 'Plan Comptable des Associations (CGNC — Avis CNC n° 6)',
    autorite: 'Conseil National de la Comptabilité (CNC) / DGI Maroc',
    devise: 'MAD',
    titreLiasse: 'ÉTATS DE SYNTHÈSE DES ASSOCIATIONS (MAROC — CGNC)',
    titreBilan: 'BILAN ASSOCIATIF (ACTIF / PASSIF — MODÈLE MAROCAIN)',
    titreResultat: 'COMPTE DE PRODUITS ET CHARGES (CPC ASSOCIATIF)',
    titreFlux: 'TABLEAU DES EMPLOIS ET RESSOURCES (TER)',
    titreAnnexe: 'ÉTAT DES INFORMATIONS COMPLÉMENTAIRES (ETIC)',
    labelFondsPropres: 'Fonds associatifs, réserves et apports sans droit de reprise',
    labelRessources: 'PRODUITS COURANTS & SUBVENTIONS (Classe 7)',
    labelEmplois: 'CHARGES COURANTES & AIDES VERSÉES (Classe 6)',
    labelResultat: 'EXCÉDENT OU INSUFFISANCE DE L’EXERCICE',
    supportsSmt: true,
  },
  MR: {
    code: 'MR',
    pays: 'République Islamique de Mauritanie',
    nomCourt: 'Mauritanie (PCM ONG)',
    norme: 'Plan Comptable Mauritanien adapté aux ONG & Associations (PCM)',
    autorite: 'Direction Générale des Impôts (DGI Mauritanie) / MIDEC',
    devise: 'MRU',
    titreLiasse: 'ÉTATS FINANCIERS DES ONG & ASSOCIATIONS (MAURITANIE)',
    titreBilan: 'BILAN PCM ONG (ACTIF & PASSIF EN MRU)',
    titreResultat: 'COMPTE DE RÉSULTAT DES PROJETS & FONCTIONNEMENT',
    titreFlux: 'TABLEAU DE TRÉSORERIE & FINANCEMENTS BAILLEURS',
    titreAnnexe: 'ANNEXES SUBVENTIONS & FONDS AFFECTÉS',
    labelFondsPropres: 'Fonds associatifs et dotations permanentes',
    labelRessources: 'RESSOURCES & CONTRIBUTIONS BAILLEURS',
    labelEmplois: 'CHARGES DE PROGRAMMES & FONCTIONNEMENT',
    labelResultat: 'RÉSULTAT NET ASSOCIATIF (EXCÉDENT / DÉFICIT)',
    supportsSmt: true,
  },
  NG: {
    code: 'NG',
    pays: 'Federal Republic of Nigeria',
    nomCourt: 'Nigéria (IPSAS / CAMA)',
    norme: 'IPSAS / IFRS for Non-Profit Entities & CAMA Part F (FRCN)',
    autorite: 'Financial Reporting Council of Nigeria (FRCN) / CAC / FIRS',
    devise: 'NGN',
    titreLiasse: 'NON-PROFIT FINANCIAL STATEMENTS (NIGERIA — FRCN / IPSAS)',
    titreBilan: 'STATEMENT OF FINANCIAL POSITION (ASSETS, NET ASSETS & LIABILITIES)',
    titreResultat: 'STATEMENT OF FINANCIAL PERFORMANCE (INCOME & EXPENDITURE)',
    titreFlux: 'STATEMENT OF CASH FLOWS (OPERATING, INVESTING, FINANCING)',
    titreAnnexe: 'NOTES ON RESTRICTED & UNRESTRICTED FUNDS',
    labelFondsPropres: 'Accumulated Unrestricted & Restricted Net Assets',
    labelRessources: 'REVENUE, GRANTS & DONATIONS',
    labelEmplois: 'PROGRAM & ADMINISTRATIVE EXPENSES',
    labelResultat: 'NET SURPLUS / (DEFICIT) FOR THE PERIOD',
    supportsSmt: false,
  },
  GH: {
    code: 'GH',
    pays: 'Republic of Ghana',
    nomCourt: 'Ghana (IPSAS / Act 992)',
    norme: 'IPSAS / Ghana NPO Accounting Standards (Companies Act 992)',
    autorite: 'ICAG / Registrar General’s Department / GRA Ghana',
    devise: 'GHS',
    titreLiasse: 'NGO & NPO FINANCIAL STATEMENTS (GHANA — ICAG / IPSAS)',
    titreBilan: 'STATEMENT OF FINANCIAL POSITION (GHANA NPO)',
    titreResultat: 'INCOME & EXPENDITURE ACCOUNT (STATEMENT OF ACTIVITIES)',
    titreFlux: 'STATEMENT OF CASH FLOWS',
    titreAnnexe: 'NOTES TO THE ACCOUNTS & DONOR FUND SCHEDULE',
    labelFondsPropres: 'Accumulated Fund & Restricted Project Reserves',
    labelRessources: 'GRANTS, DONATIONS & SUBSCRIPTIONS',
    labelEmplois: 'PROGRAMME DELIVERY & GOVERNANCE COSTS',
    labelResultat: 'SURPLUS / (DEFICIT) CARRIED TO ACCUMULATED FUND',
    supportsSmt: false,
  },
}

export const LISTE_REFERENTIELS_ONG: ReferentielOngConfig[] = Object.values(REFERENTIELS_ONG)

