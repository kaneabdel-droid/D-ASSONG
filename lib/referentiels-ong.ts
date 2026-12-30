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
  couverture: {
    enteteLigne1: string
    enteteLigne2: string
    enteteLigne3: string
    enteteLigne4: string
    titreLigne1: string
    titreLigne2: string
    labelExerciceClos: string
    labelDesignation: string
    labelDenomination: string
    labelSigle: string
    labelAdresse: string
    labelIdFiscal: string
    labelDocsDeposes: string
    labelDateDepot: string
    labelAgentReception: string
    labelSignatureCachet: string
  }
  identification: {
    titre: string
    labelGreffe: string
    labelRegistre: string
    labelCaisseSociale: string
    labelExpertOrdre: string
    labelApprouveAG: string
    labelCertifie: string
    labelDomiciliations: string
    labelBanque: string
    labelNumeroCompte: string
  }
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
    couverture: {
      enteteLigne1: 'REPUBLIQUE DU SENEGAL / ESPACE OHADA',
      enteteLigne2: "MINISTERE DE L'ECONOMIE ET DES FINANCES",
      enteteLigne3: 'DIRECTION GENERALE DES IMPOTS ET DES DOMAINES (DGID)',
      enteteLigne4: 'CENTRE DE DEPOT DES ETATS FINANCIERS',
      titreLigne1: 'ETATS FINANCIERS NORMALISES DU SYSTEME',
      titreLigne2: 'COMPTABLE DES ENTITES A BUT NON LUCRATIF (SYCEBNL)',
      labelExerciceClos: 'EXERCICE CLOS LE :',
      labelDesignation: "DESIGNATION DE L'ENTITE",
      labelDenomination: 'DENOMINATION SOCIALE :',
      labelSigle: 'SIGLE USUEL :',
      labelAdresse: 'ADRESSE COMPLETE :',
      labelIdFiscal: "N° D'IDENTIFICATION FISCAL (NINEA/IFU) :",
      labelDocsDeposes: 'Documents déposés',
      labelDateDepot: 'Date de dépôt',
      labelAgentReception: "Nom de l'agent de la DGI ayant réceptionné le dépôt",
      labelSignatureCachet: "Signature de l'agent et cachet du service",
    },
    identification: {
      titre: "FICHE D'IDENTIFICATION ET RENSEIGNEMENTS DIVERS",
      labelGreffe: 'Greffe',
      labelRegistre: 'N° RCCM / Récépissé',
      labelCaisseSociale: 'N° Caisse sociale (CSS/IPRES)',
      labelExpertOrdre: 'INSCRIT A L’ORDRE NATIONAL DES EXPERTS COMPTABLES (ONECCA)',
      labelApprouveAG: 'Approuvés par l’AG',
      labelCertifie: 'États financiers certifiés',
      labelDomiciliations: 'Domiciliations bancaires',
      labelBanque: 'Banque',
      labelNumeroCompte: 'Numéro de compte',
    },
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
    couverture: {
      enteteLigne1: 'ROYAUME DU MAROC',
      enteteLigne2: "MINISTERE DE L'ECONOMIE ET DES FINANCES",
      enteteLigne3: 'DIRECTION GENERALE DES IMPOTS (DGI MAROC)',
      enteteLigne4: 'CENTRE DE DEPOT DES ETATS DE SYNTHESE',
      titreLigne1: 'ETATS DE SYNTHESE NORMALISES DES ASSOCIATIONS',
      titreLigne2: 'PLAN COMPTABLE DES ASSOCIATIONS (CGNC MAROC)',
      labelExerciceClos: 'EXERCICE CLOS LE :',
      labelDesignation: "DESIGNATION DE L'ASSOCIATION / ENTITE",
      labelDenomination: 'DENOMINATION :',
      labelSigle: 'SIGLE USUEL :',
      labelAdresse: 'ADRESSE COMPLETE :',
      labelIdFiscal: 'IDENTIFIANT FISCAL (IF) / ICE :',
      labelDocsDeposes: 'Documents déposés',
      labelDateDepot: 'Date de dépôt',
      labelAgentReception: "Nom de l'agent de la DGI ayant réceptionné le dépôt",
      labelSignatureCachet: "Signature de l'agent et cachet du service",
    },
    identification: {
      titre: "FICHE D'IDENTIFICATION & RENSEIGNEMENTS COMPLEMENTAIRES (ETIC)",
      labelGreffe: 'Tribunal / Préfecture',
      labelRegistre: 'N° Récépissé Association',
      labelCaisseSociale: 'N° CNSS Maroc',
      labelExpertOrdre: 'INSCRIT A L’ORDRE DES EXPERTS-COMPTABLES DU MAROC (OEC)',
      labelApprouveAG: 'Approuvés par l’AG',
      labelCertifie: 'États certifiés (CAC)',
      labelDomiciliations: 'Domiciliations bancaires',
      labelBanque: 'Banque',
      labelNumeroCompte: 'RIB / Numéro de compte',
    },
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
    couverture: {
      enteteLigne1: 'REPUBLIQUE ISLAMIQUE DE MAURITANIE',
      enteteLigne2: 'MINISTERE DES FINANCES',
      enteteLigne3: 'DIRECTION GENERALE DES IMPOTS (DGI MAURITANIE)',
      enteteLigne4: 'CENTRE DE DEPOT DES ETATS FINANCIERS',
      titreLigne1: 'ETATS FINANCIERS NORMALISES DES ONG & ASSOCIATIONS',
      titreLigne2: 'PLAN COMPTABLE MAURITANIEN (PCM)',
      labelExerciceClos: 'EXERCICE CLOS LE :',
      labelDesignation: "DESIGNATION DE L'ONG / ASSOCIATION",
      labelDenomination: 'DENOMINATION :',
      labelSigle: 'SIGLE USUEL :',
      labelAdresse: 'ADRESSE COMPLETE :',
      labelIdFiscal: "N° D'IDENTIFICATION FISCALE (NIF) :",
      labelDocsDeposes: 'Documents déposés',
      labelDateDepot: 'Date de dépôt',
      labelAgentReception: "Nom de l'agent de la DGI ayant réceptionné le dépôt",
      labelSignatureCachet: "Signature de l'agent et cachet du service",
    },
    identification: {
      titre: "FICHE D'IDENTIFICATION ET RENSEIGNEMENTS DIVERS (PCM)",
      labelGreffe: 'Autorité / MIDEC',
      labelRegistre: 'N° Agrément / Récépissé',
      labelCaisseSociale: 'N° CNSS Mauritanie',
      labelExpertOrdre: 'EXPERT-COMPTABLE AGREE (ONECE MAURITANIE)',
      labelApprouveAG: 'Approuvés par l’AG',
      labelCertifie: 'États certifiés',
      labelDomiciliations: 'Domiciliations bancaires',
      labelBanque: 'Banque',
      labelNumeroCompte: 'Numéro de compte',
    },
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
    couverture: {
      enteteLigne1: 'FEDERAL REPUBLIC OF NIGERIA',
      enteteLigne2: 'FEDERAL MINISTRY OF FINANCE',
      enteteLigne3: 'FEDERAL INLAND REVENUE SERVICE (FIRS) / CAC',
      enteteLigne4: 'FINANCIAL REPORTING COUNCIL OF NIGERIA (FRCN)',
      titreLigne1: 'STATUTORY FINANCIAL STATEMENTS FOR NON-PROFIT ENTITIES',
      titreLigne2: 'IPSAS / IFRS FOR NPOs & CAMA PART F',
      labelExerciceClos: 'FINANCIAL YEAR ENDED :',
      labelDesignation: 'DESIGNATION OF THE ENTITY',
      labelDenomination: 'REGISTERED NAME :',
      labelSigle: 'ACRONYM / SHORT NAME :',
      labelAdresse: 'REGISTERED ADDRESS :',
      labelIdFiscal: 'TAX IDENTIFICATION NO. (TIN) / CAC RC :',
      labelDocsDeposes: 'Documents Filed',
      labelDateDepot: 'Filing Date',
      labelAgentReception: 'Name of FIRS / CAC Receiving Officer',
      labelSignatureCachet: 'Officer Signature & Official Stamp',
    },
    identification: {
      titre: 'ENTITY IDENTIFICATION & STATUTORY PARTICULARS',
      labelGreffe: 'CAC Registry',
      labelRegistre: 'CAC RC / IT Number',
      labelCaisseSociale: 'NSITF / PENCOM No.',
      labelExpertOrdre: 'CHARTERED ACCOUNTANT (ICAN / ANAN)',
      labelApprouveAG: 'Approved by Board / AGM',
      labelCertifie: 'Audited Financial Statements',
      labelDomiciliations: 'Bankers / Bank Accounts',
      labelBanque: 'Bank Name',
      labelNumeroCompte: 'Account Number / NUBAN',
    },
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
    couverture: {
      enteteLigne1: 'REPUBLIC OF GHANA',
      enteteLigne2: 'MINISTRY OF FINANCE',
      enteteLigne3: 'GHANA REVENUE AUTHORITY (GRA) / ORC',
      enteteLigne4: 'INSTITUTE OF CHARTERED ACCOUNTANTS, GHANA (ICAG)',
      titreLigne1: 'STATUTORY FINANCIAL STATEMENTS FOR NGOs & NPOs',
      titreLigne2: 'IPSAS / GHANA NPO ACCOUNTING STANDARDS (ACT 992)',
      labelExerciceClos: 'FINANCIAL YEAR ENDED :',
      labelDesignation: 'DESIGNATION OF THE ENTITY',
      labelDenomination: 'REGISTERED NAME :',
      labelSigle: 'ACRONYM / SHORT NAME :',
      labelAdresse: 'REGISTERED ADDRESS :',
      labelIdFiscal: 'TIN / ORC REGISTRATION NO. :',
      labelDocsDeposes: 'Documents Filed',
      labelDateDepot: 'Filing Date',
      labelAgentReception: 'Name of GRA / ORC Receiving Officer',
      labelSignatureCachet: 'Officer Signature & Official Stamp',
    },
    identification: {
      titre: 'ENTITY IDENTIFICATION & STATUTORY PARTICULARS (GHANA)',
      labelGreffe: 'ORC Registry',
      labelRegistre: 'ORC Registration No.',
      labelCaisseSociale: 'SSNIT Employer No.',
      labelExpertOrdre: 'CHARTERED ACCOUNTANT (ICAG GHANA)',
      labelApprouveAG: 'Approved by Board / AGM',
      labelCertifie: 'Audited Financial Statements',
      labelDomiciliations: 'Bankers / Bank Accounts',
      labelBanque: 'Bank Name',
      labelNumeroCompte: 'Account Number',
    },
  },
}

export const LISTE_REFERENTIELS_ONG: ReferentielOngConfig[] = Object.values(REFERENTIELS_ONG)

export const PAYS_EXERCICE_LISTE: { pays: string; referentiel: ReferentielOngCode }[] = [
  { pays: 'Sénégal', referentiel: 'OHADA' },
  { pays: 'Côte d’Ivoire', referentiel: 'OHADA' },
  { pays: 'Mali', referentiel: 'OHADA' },
  { pays: 'Burkina Faso', referentiel: 'OHADA' },
  { pays: 'Niger', referentiel: 'OHADA' },
  { pays: 'Togo', referentiel: 'OHADA' },
  { pays: 'Bénin', referentiel: 'OHADA' },
  { pays: 'Guinée-Bissau', referentiel: 'OHADA' },
  { pays: 'Cameroun', referentiel: 'OHADA' },
  { pays: 'Gabon', referentiel: 'OHADA' },
  { pays: 'Congo', referentiel: 'OHADA' },
  { pays: 'RD Congo', referentiel: 'OHADA' },
  { pays: 'Tchad', referentiel: 'OHADA' },
  { pays: 'Guinée', referentiel: 'OHADA' },
  { pays: 'Maroc', referentiel: 'MA' },
  { pays: 'Mauritanie', referentiel: 'MR' },
  { pays: 'Nigéria', referentiel: 'NG' },
  { pays: 'Ghana', referentiel: 'GH' },
]

export function inferReferentielFromPays(pays?: string): ReferentielOngCode {
  const p = (pays || '').toLowerCase()
  if (p.includes('maroc')) return 'MA'
  if (p.includes('maurit')) return 'MR'
  if (p.includes('nigér') || p.includes('nigeri')) return 'NG'
  if (p.includes('ghana')) return 'GH'
  return 'OHADA'
}

