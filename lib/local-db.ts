'use client'

import type { DAssongDatabase, AuditEntry, ReferentielsListes } from './types'

export const DEFAULT_REFERENTIELS_LISTES: ReferentielsListes = {
  types_activite: [
    { value: 'formation', label: 'Formation' },
    { value: 'accompagnement', label: 'Accompagnement' },
    { value: 'coaching', label: 'Coaching' },
    { value: 'atelier', label: 'Atelier' },
    { value: 'sensibilisation', label: 'Sensibilisation' },
    { value: 'distribution', label: 'Distribution' },
  ],
  types_beneficiaire: [
    { value: 'individu', label: 'Individu' },
    { value: 'menage', label: 'Ménage' },
    { value: 'groupement', label: 'Groupement' },
    { value: 'cooperative', label: 'Coopérative' },
    { value: 'ecole', label: 'École' },
    { value: 'centre_sante', label: 'Centre de santé' },
  ],
  types_partenaire: [
    { value: 'bailleur', label: 'Bailleur de fonds' },
    { value: 'technique', label: 'Partenaire technique' },
    { value: 'ong_partenaire', label: 'ONG Partenaire' },
    { value: 'mecene', label: 'Mécène / Entreprise' },
    { value: 'etat', label: 'État / Collectivité' },
  ],
  types_stock: [
    { value: 'kits_beneficiaires', label: 'Kits bénéficiaires' },
    { value: 'intrants', label: 'Intrants' },
    { value: 'fournitures', label: 'Fournitures bureau' },
    { value: 'medicaments', label: 'Médicaments / Santé' },
    { value: 'equipement', label: 'Petit équipement' },
  ],
  types_donateur: [
    { value: 'particulier', label: 'Particulier' },
    { value: 'entreprise', label: 'Entreprise / Mécène' },
    { value: 'fondation', label: 'Fondation' },
    { value: 'diaspora', label: 'Diaspora' },
    { value: 'institution', label: 'Institution' },
  ],
  types_investissement: [
    { value: 'equipement_projet', label: 'Équipement projet' },
    { value: 'materiel_informatique', label: 'Matériel informatique' },
    { value: 'materiel_transport', label: 'Matériel transport' },
    { value: 'mobilier', label: 'Mobilier' },
    { value: 'batiment', label: 'Bâtiment' },
    { value: 'terrain', label: 'Terrain' },
  ],
}

export function getReferentielsListes(db: DAssongDatabase): ReferentielsListes {
  return {
    types_activite: db.referentiels_listes?.types_activite?.length ? db.referentiels_listes.types_activite : DEFAULT_REFERENTIELS_LISTES.types_activite,
    types_beneficiaire: db.referentiels_listes?.types_beneficiaire?.length ? db.referentiels_listes.types_beneficiaire : DEFAULT_REFERENTIELS_LISTES.types_beneficiaire,
    types_partenaire: db.referentiels_listes?.types_partenaire?.length ? db.referentiels_listes.types_partenaire : DEFAULT_REFERENTIELS_LISTES.types_partenaire,
    types_stock: db.referentiels_listes?.types_stock?.length ? db.referentiels_listes.types_stock : DEFAULT_REFERENTIELS_LISTES.types_stock,
    types_donateur: db.referentiels_listes?.types_donateur?.length ? db.referentiels_listes.types_donateur : DEFAULT_REFERENTIELS_LISTES.types_donateur,
    types_investissement: db.referentiels_listes?.types_investissement?.length ? db.referentiels_listes.types_investissement : DEFAULT_REFERENTIELS_LISTES.types_investissement,
  }
}

const DB_NAME = 'dassong_local_db'
const DB_VERSION = 1
const STORE_NAME = 'vault'
const KEY_MAIN = 'main_database'
const KEY_DEVICE_ID = 'dassong_device_id'
const KEY_LICENSE_RAW = 'dassong_license_raw'
const KEY_LAST_SEEN = 'dassong_last_seen_iso'

export function createSeedDatabase(): DAssongDatabase {
  const year = new Date().getFullYear()
  return {
    version: 1,
    organisation: {
      id: 'org-1',
      nom: 'Association Actions Solidaires du Sahel',
      sigle: 'A2S-ONG',
      type_structure: 'ong',
      regime_sycebnl: 'normal',
      numero_recepisse: 'N° 01482/MINT/DGAT/DLP',
      pays: 'Sénégal',
      devise: 'FCFA',
      adresse: 'Sacré-Cœur 3, Villa N° 42, Dakar',
      telephone: '+221 77 500 00 00',
      email: 'contact@a2s-ong.org',
      exercice_courant: year,
    },
    utilisateurs: [
      {
        id: 'u-1',
        nom_complet: 'Aminata Diallo (Directrice Exécutive)',
        identifiant: 'admin',
        telephone: '+221 77 500 00 01',
        role: 'admin',
        pin_hash: '1234',
        actif: true,
        created_at: `${year}-01-05`,
      },
      {
        id: 'u-2',
        nom_complet: 'Moussa Ndiaye (RAF / Comptable)',
        identifiant: 'comptable',
        telephone: '+221 77 500 00 02',
        role: 'comptable',
        pin_hash: '2026',
        actif: true,
        created_at: `${year}-01-05`,
      },
    ],
    partenaires: [
      {
        id: 'part-1',
        nom: 'Fondation Développement Durable Afrique',
        type_partenaire: 'bailleur',
        pays: 'International',
        email: 'grants@fdda.org',
        telephone: '+33 1 42 00 00 00',
        referent: 'Claire Bernard',
        notes: 'Bailleur principal Programme Résilience Rurale',
      },
      {
        id: 'part-2',
        nom: 'Agence Nationale de Formation & Emploi',
        type_partenaire: 'etat',
        pays: 'Sénégal',
        email: 'partenariat@anfe.sn',
        telephone: '+221 33 800 10 20',
        referent: 'Ibrahima Sarr',
        notes: 'Co-financement formations professionnelles',
      },
    ],
    programmes: [
      {
        id: 'prog-1',
        code: 'PRG-01',
        nom: 'Autonomisation Économique des Femmes & Jeunes',
        objectif_global: 'Renforcer les capacités entrepreneuriales et la résilience de 1 200 bénéficiaires.',
        date_debut: `${year}-01-01`,
        date_fin: `${year + 1}-12-31`,
        statut: 'en_cours',
      },
    ],
    projets: [
      {
        id: 'proj-1',
        programme_id: 'prog-1',
        code: 'P-AGRI-26',
        nom: 'Appui aux Groupements Maraîchers de Niayes',
        responsable: 'Fatou Fall',
        zone_intervention: 'Thiès & Louga',
        date_debut: `${year}-01-15`,
        date_fin: `${year}-12-20`,
        budget_total: 45000000,
        statut: 'en_cours',
      },
      {
        id: 'proj-2',
        programme_id: 'prog-1',
        code: 'P-COACH-26',
        nom: 'Incubation & Coaching Micro-Entreprises Jeunes',
        responsable: 'Ousmane Diop',
        zone_intervention: 'Dakar & Kaolack',
        date_debut: `${year}-03-01`,
        date_fin: `${year}-11-30`,
        budget_total: 22000000,
        statut: 'en_cours',
      },
    ],
    subventions: [
      {
        id: 'sub-1',
        bailleur_id: 'part-1',
        projet_id: 'proj-1',
        reference_convention: 'CONV-FDDA-2026-09',
        intitule: 'Subvention Résilience Maraîchère Niayes',
        montant_accorde: 40000000,
        montant_recu: 28000000,
        date_signature: `${year}-01-10`,
        date_echeance: `${year}-12-31`,
        conditions: 'Rapport narratif & financier semestriel SYCEBNL',
        statut: 'active',
      },
      {
        id: 'sub-2',
        bailleur_id: 'part-2',
        projet_id: 'proj-2',
        reference_convention: 'CONV-ANFE-2026-03',
        intitule: 'Dotation Programme Coaching Jeunes',
        montant_accorde: 18000000,
        montant_recu: 12000000,
        date_signature: `${year}-02-20`,
        date_echeance: `${year}-11-30`,
        conditions: 'Justificatifs de présence aux formations exigés',
        statut: 'active',
      },
    ],
    lignes_budgetaires: [
      {
        id: 'lb-1',
        projet_id: 'proj-1',
        exercice: year,
        code_ligne: '601-ACT',
        rubrique: 'Intrants & kits maraîchers pour groupements',
        categorie: 'activites',
        montant_prevu: 20000000,
        montant_engage: 12500000,
        montant_decaisse: 11000000,
      },
      {
        id: 'lb-2',
        projet_id: 'proj-1',
        exercice: year,
        code_ligne: '621-FORM',
        rubrique: 'Formations techniques & accompagnement terrain',
        categorie: 'activites',
        montant_prevu: 10000000,
        montant_engage: 5400000,
        montant_decaisse: 4800000,
      },
      {
        id: 'lb-3',
        projet_id: 'proj-2',
        exercice: year,
        code_ligne: '661-PERS',
        rubrique: 'Honoraires coachs & mentors',
        categorie: 'personnel',
        montant_prevu: 12000000,
        montant_engage: 6000000,
        montant_decaisse: 5200000,
      },
    ],
    demandes_fonds: [
      {
        id: 'df-1',
        projet_id: 'proj-1',
        ligne_budgetaire_id: 'lb-2',
        reference: `DF-${year}-001`,
        objet: 'Atelier de formation en irrigation goutte-à-goutte (Thiès)',
        montant_demande: 1850000,
        demandeur: 'Fatou Fall',
        beneficiaire_paiement: 'Centre Formation Agro-Thiès',
        date_demande: `${year}-04-12`,
        urgence: 'normale',
        statut: 'approuvee_finance',
        valide_par: 'Moussa Ndiaye',
      },
      {
        id: 'df-2',
        projet_id: 'proj-2',
        ligne_budgetaire_id: 'lb-3',
        reference: `DF-${year}-002`,
        objet: 'Session de coaching cohorte 2 — Gestion financière',
        montant_demande: 950000,
        demandeur: 'Ousmane Diop',
        beneficiaire_paiement: 'Cabinet Horizon Coaching',
        date_demande: `${year}-05-03`,
        urgence: 'urgente',
        statut: 'soumise',
      },
    ],
    comptes_tresorerie: [
      {
        id: 'cpt-1',
        code: '5211',
        intitule: 'Compte Bancaire Projet (CBAO)',
        type_compte: 'banque',
        numero_compte: 'SN012 00104 009821445',
        solde_initial: 5000000,
        solde_actuel: 19300000,
      },
      {
        id: 'cpt-2',
        code: '5711',
        intitule: 'Caisse Menues Dépenses Siège',
        type_compte: 'caisse',
        numero_compte: 'CAISSE-01',
        solde_initial: 500000,
        solde_actuel: 2000000,
      },
    ],
    mouvements_tresorerie: [
      {
        id: 'mv-1',
        compte_id: 'cpt-1',
        projet_id: 'proj-1',
        subvention_id: 'sub-1',
        date_operation: `${year}-01-20`,
        type_mouvement: 'encaissement',
        categorie: 'Subvention d’exploitation',
        libelle: 'Tranche 1 Convention FDDA-2026-09',
        reference_piece: 'VIR-FDDA-01',
        mode_paiement: 'virement',
        montant: 28000000,
      },
      {
        id: 'mv-2',
        compte_id: 'cpt-1',
        projet_id: 'proj-1',
        date_operation: `${year}-02-15`,
        type_mouvement: 'decaissement',
        categorie: 'Achats & fournitures projets',
        libelle: 'Achat kits d’irrigation pour 10 groupements',
        reference_piece: 'CHQ-4412',
        mode_paiement: 'cheque',
        montant: 11000000,
      },
      {
        id: 'mv-3',
        compte_id: 'cpt-2',
        projet_id: 'proj-2',
        date_operation: `${year}-03-10`,
        type_mouvement: 'encaissement',
        categorie: 'Dons et legs',
        libelle: 'Don individuel mécène local',
        reference_piece: 'REC-008',
        mode_paiement: 'wave',
        montant: 1500000,
      },
    ],
    ecritures_comptables: [
      {
        id: 'ec-1',
        exercice: year,
        date_ecriture: `${year}-01-01`,
        journal: 'AN',
        numero_piece: 'AN-001',
        compte_sycebnl: '102',
        libelle_compte: 'Fonds associatifs sans droit de reprise',
        libelle_ecriture: 'Report fonds associatifs ouverture',
        debit: 0,
        credit: 5500000,
      },
      {
        id: 'ec-1b',
        exercice: year,
        date_ecriture: `${year}-01-01`,
        journal: 'AN',
        numero_piece: 'AN-001',
        compte_sycebnl: '521',
        libelle_compte: 'Banque Principale',
        libelle_ecriture: 'Report solde banque ouverture',
        debit: 5000000,
        credit: 0,
      },
      {
        id: 'ec-1c',
        exercice: year,
        date_ecriture: `${year}-01-01`,
        journal: 'AN',
        numero_piece: 'AN-001',
        compte_sycebnl: '571',
        libelle_compte: 'Caisse Siège',
        libelle_ecriture: 'Report solde caisse ouverture',
        debit: 500000,
        credit: 0,
      },
      {
        id: 'ec-2',
        exercice: year,
        date_ecriture: `${year}-01-20`,
        journal: 'BQ',
        numero_piece: 'VIR-FDDA-01',
        compte_sycebnl: '711',
        libelle_compte: 'Subventions d’exploitation reçues',
        libelle_ecriture: 'Encaissement tranche 1 FDDA',
        debit: 0,
        credit: 28000000,
        projet_id: 'proj-1',
      },
      {
        id: 'ec-2b',
        exercice: year,
        date_ecriture: `${year}-01-20`,
        journal: 'BQ',
        numero_piece: 'VIR-FDDA-01',
        compte_sycebnl: '521',
        libelle_compte: 'Banque Principale',
        libelle_ecriture: 'Encaissement tranche 1 FDDA (Banque)',
        debit: 28000000,
        credit: 0,
        projet_id: 'proj-1',
      },
      {
        id: 'ec-inv1a',
        exercice: year,
        date_ecriture: `${year}-02-10`,
        journal: 'OD',
        numero_piece: 'IMM-2026-01',
        compte_sycebnl: '241',
        libelle_compte: 'Matériel et équipement projets',
        libelle_ecriture: 'Acquisition moto-pompes solaires (lot de 5)',
        debit: 6500000,
        credit: 0,
        projet_id: 'proj-1',
      },
      {
        id: 'ec-inv1b',
        exercice: year,
        date_ecriture: `${year}-02-10`,
        journal: 'OD',
        numero_piece: 'IMM-2026-01',
        compte_sycebnl: '141',
        libelle_compte: 'Subventions d’investissement',
        libelle_ecriture: 'Financement subvention FDDA moto-pompes',
        debit: 0,
        credit: 6500000,
        projet_id: 'proj-1',
      },
      {
        id: 'ec-3',
        exercice: year,
        date_ecriture: `${year}-02-15`,
        journal: 'BQ',
        numero_piece: 'CHQ-4412',
        compte_sycebnl: '601',
        libelle_compte: 'Achats de fournitures et kits projets',
        libelle_ecriture: 'Acquisition kits irrigation',
        debit: 11000000,
        credit: 0,
        projet_id: 'proj-1',
      },
      {
        id: 'ec-3b',
        exercice: year,
        date_ecriture: `${year}-02-15`,
        journal: 'BQ',
        numero_piece: 'CHQ-4412',
        compte_sycebnl: '521',
        libelle_compte: 'Banque Principale',
        libelle_ecriture: 'Règlement kits irrigation (Banque)',
        debit: 0,
        credit: 11000000,
        projet_id: 'proj-1',
      },
      {
        id: 'ec-inv2a',
        exercice: year,
        date_ecriture: `${year}-03-05`,
        journal: 'BQ',
        numero_piece: 'IMM-2026-02',
        compte_sycebnl: '244',
        libelle_compte: 'Matériel informatique',
        libelle_ecriture: 'Acquisition ordinateurs salle formation (6 unités)',
        debit: 2700000,
        credit: 0,
        projet_id: 'proj-2',
      },
      {
        id: 'ec-inv2b',
        exercice: year,
        date_ecriture: `${year}-03-05`,
        journal: 'BQ',
        numero_piece: 'IMM-2026-02',
        compte_sycebnl: '521',
        libelle_compte: 'Banque Principale',
        libelle_ecriture: 'Règlement ordinateurs salle formation (Banque)',
        debit: 0,
        credit: 2700000,
        projet_id: 'proj-2',
      },
      {
        id: 'ec-4',
        exercice: year,
        date_ecriture: `${year}-03-10`,
        journal: 'CA',
        numero_piece: 'REC-008',
        compte_sycebnl: '754',
        libelle_compte: 'Dons manuels et mécénat',
        libelle_ecriture: 'Don mécène local',
        debit: 0,
        credit: 1500000,
        projet_id: 'proj-2',
      },
      {
        id: 'ec-4b',
        exercice: year,
        date_ecriture: `${year}-03-10`,
        journal: 'CA',
        numero_piece: 'REC-008',
        compte_sycebnl: '571',
        libelle_compte: 'Caisse Siège',
        libelle_ecriture: 'Encaissement don mécène local (Caisse)',
        debit: 1500000,
        credit: 0,
        projet_id: 'proj-2',
      },
      {
        id: 'ec-amort1',
        exercice: year,
        date_ecriture: `${year}-12-31`,
        journal: 'OD',
        numero_piece: 'AMORT-001',
        compte_sycebnl: '681',
        libelle_compte: 'Dotations aux amortissements',
        libelle_ecriture: 'Dotation amortissements immobilisations exercice',
        debit: 1100000,
        credit: 0,
      },
      {
        id: 'ec-amort2',
        exercice: year,
        date_ecriture: `${year}-12-31`,
        journal: 'OD',
        numero_piece: 'AMORT-001',
        compte_sycebnl: '284',
        libelle_compte: 'Amortissements matériel et équipements',
        libelle_ecriture: 'Amortissement cumulé moto-pompes & ordinateurs',
        debit: 0,
        credit: 1100000,
      },
    ],
    investissements: [
      {
        id: 'inv-1',
        projet_id: 'proj-1',
        code_immo: 'IMM-2026-01',
        designation: 'Moto-pompes solaires (lot de 5)',
        categorie: 'equipement_projet',
        date_acquisition: `${year}-02-10`,
        valeur_origine: 6500000,
        duree_amortissement_ans: 5,
        amortissement_cumule: 650000,
        financement: 'Subvention FDDA',
        localisation: 'Zone Niayes — Thiès',
        etat: 'neuf',
      },
      {
        id: 'inv-2',
        projet_id: 'proj-2',
        code_immo: 'IMM-2026-02',
        designation: 'Ordinateurs portables salle formation (6 unités)',
        categorie: 'materiel_informatique',
        date_acquisition: `${year}-03-05`,
        valeur_origine: 2700000,
        duree_amortissement_ans: 3,
        amortissement_cumule: 450000,
        financement: 'Fonds propres & ANFE',
        localisation: 'Siège Dakar',
        etat: 'bon',
      },
    ],
    dotations_dons: [
      {
        id: 'don-1',
        projet_id: 'proj-2',
        type_apport: 'don_numeraire',
        donateur: 'Groupe Sénégalaise de Commerce',
        date_reception: `${year}-03-10`,
        valeur_estimee: 1500000,
        description: 'Soutien financier pour bourses jeunes entrepreneurs',
        affectation: 'Projet Incubation Jeunes',
        recu_fiscal_numero: `RF-${year}-001`,
      },
      {
        id: 'don-2',
        projet_id: 'proj-1',
        type_apport: 'don_nature',
        donateur: 'Coopérative Semences du Nord',
        date_reception: `${year}-03-22`,
        valeur_estimee: 850000,
        description: 'Don de 200 kg de semences certifiées oignon & tomate',
        affectation: 'Groupements Maraîchers Niayes',
        recu_fiscal_numero: `RF-${year}-002`,
      },
    ],
    activites: [
      {
        id: 'act-1',
        projet_id: 'proj-1',
        code: 'ACT-F01',
        type_activite: 'formation',
        titre: 'Formation en agroécologie & gestion de l’eau',
        lieu: 'Thiès — Centre Rural',
        date_debut: `${year}-03-15`,
        date_fin: `${year}-03-18`,
        formateur_coach: 'Ing. Mamadou Sow',
        budget_alloue: 2500000,
        cout_reel: 2320000,
        nb_participants_prevus: 45,
        nb_participants_reels: 48,
        statut: 'realisee',
        compte_rendu: '48 responsables de groupements formés avec remise de manuels.',
      },
      {
        id: 'act-2',
        projet_id: 'proj-2',
        code: 'ACT-C01',
        type_activite: 'coaching',
        titre: 'Coaching individuel Business Model Canvas',
        lieu: 'Dakar — Incubateur A2S',
        date_debut: `${year}-04-10`,
        date_fin: `${year}-05-10`,
        formateur_coach: 'Awa Mbaye (Coach senior)',
        budget_alloue: 1800000,
        cout_reel: 950000,
        nb_participants_prevus: 30,
        nb_participants_reels: 28,
        statut: 'en_cours',
        compte_rendu: 'Suivi bimensuel de 28 porteurs de projets.',
      },
    ],
    beneficiaires: [
      {
        id: 'ben-1',
        projet_id: 'proj-1',
        code: 'BEN-001',
        nom_complet: 'GIE Femmes Vaillantes de Keur Moussa',
        type_beneficiaire: 'groupement',
        genre: 'F',
        age: 34,
        telephone: '+221 77 210 11 22',
        localite: 'Keur Moussa (Thiès)',
        vulnerabilite: 'Accès limité à l’eau et au crédit',
        date_inscription: `${year}-02-01`,
        statut: 'actif',
      },
      {
        id: 'ben-2',
        projet_id: 'proj-2',
        code: 'BEN-002',
        nom_complet: 'Cheikh Tidiane Gueye',
        type_beneficiaire: 'individu',
        genre: 'M',
        age: 24,
        telephone: '+221 76 440 88 99',
        localite: 'Pikine (Dakar)',
        vulnerabilite: 'Jeune diplômé sans emploi',
        date_inscription: `${year}-03-12`,
        statut: 'actif',
      },
    ],
    personnel: [
      {
        id: 'pers-1',
        matricule: 'ONG-001',
        nom_complet: 'Aminata Diallo',
        poste: 'Directrice Exécutive',
        departement: 'Direction Générale',
        type_contrat: 'CDI',
        date_embauche: `${year - 2}-02-01`,
        salaire_brut: 850000,
        telephone: '+221 77 500 00 01',
        statut: 'actif',
      },
      {
        id: 'pers-2',
        matricule: 'ONG-002',
        nom_complet: 'Moussa Ndiaye',
        poste: 'Responsable Administratif & Financier',
        departement: 'Finance & Comptabilité',
        type_contrat: 'CDI',
        date_embauche: `${year - 1}-04-15`,
        salaire_brut: 650000,
        telephone: '+221 77 500 00 02',
        statut: 'actif',
      },
      {
        id: 'pers-3',
        matricule: 'ONG-003',
        nom_complet: 'Fatou Fall',
        poste: 'Cheffe de Projet Agronomie',
        departement: 'Programmes & Terrain',
        type_contrat: 'CDD',
        date_embauche: `${year}-01-10`,
        salaire_brut: 520000,
        telephone: '+221 77 500 00 03',
        statut: 'actif',
      },
    ],
    stocks: [
      {
        id: 'stk-1',
        code: 'KIT-MAR-01',
        designation: 'Kits d’irrigation goutte-à-goutte',
        categorie: 'kits_beneficiaires',
        unite: 'kit',
        quantite_stock: 35,
        seuil_alerte: 10,
        cout_unitaire: 185000,
        magasin: 'Magasin Central Thiès',
      },
      {
        id: 'stk-2',
        code: 'SEM-OIG-02',
        designation: 'Semences certifiées Oignon (Sachets 500g)',
        categorie: 'intrants',
        unite: 'sachet',
        quantite_stock: 120,
        seuil_alerte: 30,
        cout_unitaire: 4500,
        magasin: 'Magasin Central Thiès',
      },
    ],
    creances_dettes: [
      {
        id: 'cd-1',
        type_ecriture: 'creance',
        tiers: 'Fondation Développement Durable Afrique',
        objet: 'Solde Tranche 2 Convention FDDA-2026-09',
        projet_id: 'proj-1',
        date_emission: `${year}-01-10`,
        date_echeance: `${year}-09-30`,
        montant_total: 12000000,
        montant_regle: 0,
        statut: 'en_cours',
      },
      {
        id: 'cd-2',
        type_ecriture: 'dette',
        tiers: 'Agro-Équipements du Sahel SARL',
        objet: 'Facture reliquat moto-pompes solaires',
        projet_id: 'proj-1',
        date_emission: `${year}-02-15`,
        date_echeance: `${year}-06-15`,
        montant_total: 1800000,
        montant_regle: 1000000,
        statut: 'partiel',
      },
    ],
    indicateurs_se: [
      {
        id: 'ind-1',
        programme_id: 'prog-1',
        projet_id: 'proj-1',
        code: 'IND-01',
        intitule: 'Nombre de groupements féminins équipés en irrigation solaire',
        unite: 'groupements',
        valeur_reference: 0,
        valeur_cible: 20,
        valeur_atteinte: 14,
        source_verification: 'PV de remise signés & fiches terrain',
        responsable: 'Fatou Fall',
      },
      {
        id: 'ind-2',
        programme_id: 'prog-1',
        projet_id: 'proj-2',
        code: 'IND-02',
        intitule: 'Jeunes entrepreneurs accompagnés ayant lancé leur activité',
        unite: 'jeunes',
        valeur_reference: 0,
        valeur_cible: 50,
        valeur_atteinte: 32,
        source_verification: 'Registre de coaching & attestations',
        responsable: 'Ousmane Diop',
      },
    ],
    marches_commandes: [
      {
        id: 'mar-1',
        reference: `AO-${year}-001`,
        type_procedure: 'appel_offres',
        objet: 'Acquisition de 50 kits d’irrigation solaire pour les Niayes',
        projet_id: 'proj-1',
        date_publication: `${year}-01-18`,
        date_cloture: `${year}-02-05`,
        budget_estime: 9500000,
        attributaire: 'Agro-Équipements du Sahel SARL',
        montant_attribue: 9250000,
        statut: 'livre',
      },
      {
        id: 'mar-2',
        reference: `BC-${year}-004`,
        type_procedure: 'demande_cotation',
        objet: 'Prestation impression manuels de formation & supports coaching',
        projet_id: 'proj-2',
        date_publication: `${year}-04-02`,
        date_cloture: `${year}-04-12`,
        budget_estime: 1400000,
        attributaire: 'Imprimerie Moderne Dakar',
        montant_attribue: 1280000,
        statut: 'commande_emise',
      },
    ],
    donateurs: [
      {
        id: 'donat-1',
        code: 'DON-001',
        nom: 'Groupe Sénégalaise de Commerce',
        type_donateur: 'entreprise',
        pays: 'Sénégal',
        telephone: '+221 33 820 11 00',
        email: 'rse@gsc.sn',
        adresse: 'Plateau, Dakar',
        notes: 'Mécène annuel bourses jeunes entrepreneurs',
      },
      {
        id: 'donat-2',
        code: 'DON-002',
        nom: 'Coopérative Semences du Nord',
        type_donateur: 'institution',
        pays: 'Sénégal',
        telephone: '+221 77 310 44 55',
        email: 'contact@semencesnord.sn',
        adresse: 'Saint-Louis',
        notes: 'Apport régulier de semences certifiées',
      },
    ],
    tranches_age: [
      { id: 'ta-1', label: '0 - 14 ans (Enfants)', min: 0, max: 14 },
      { id: 'ta-2', label: '15 - 24 ans (Jeunes)', min: 15, max: 24 },
      { id: 'ta-3', label: '25 - 35 ans (Jeunes adultes)', min: 25, max: 35 },
      { id: 'ta-4', label: '36 - 59 ans (Adultes)', min: 36, max: 59 },
      { id: 'ta-5', label: '60 ans et + (Seniors)', min: 60, max: null },
    ],
    adherents: [
      {
        id: 'adh-1',
        numero_membre: 'ADH-001',
        nom_complet: 'Aminata Diallo',
        genre: 'F',
        age: 39,
        telephone: '+221 77 500 00 01',
        email: 'aminata@a2s-ong.org',
        qualite: 'fondateur',
        date_adhesion: `${year - 3}-01-15`,
        statut: 'actif',
      },
      {
        id: 'adh-2',
        numero_membre: 'ADH-002',
        nom_complet: 'Ibrahima Sarr',
        genre: 'M',
        age: 31,
        telephone: '+221 77 620 33 44',
        email: 'ibrahima.sarr@mail.com',
        qualite: 'actif',
        date_adhesion: `${year - 1}-05-10`,
        statut: 'actif',
      },
    ],
    cotisations: [
      {
        id: 'cot-1',
        adherent_id: 'adh-1',
        annee: year,
        periode: `Année ${year}`,
        montant_du: 25000,
        montant_paye: 25000,
        date_paiement: `${year}-01-25`,
        mode_paiement: 'wave',
        recu_numero: `COT-${year}-001`,
        statut: 'a_jour',
      },
      {
        id: 'cot-2',
        adherent_id: 'adh-2',
        annee: year,
        periode: `Année ${year}`,
        montant_du: 15000,
        montant_paye: 5000,
        date_paiement: `${year}-02-10`,
        mode_paiement: 'especes',
        recu_numero: `COT-${year}-002`,
        statut: 'partiel',
      },
    ],
    pointages_rh: [
      {
        id: 'pt-1',
        personnel_id: 'pers-3',
        projet_id: 'proj-1',
        date_pointage: `${year}-04-14`,
        heures_travaillees: 8,
        tache: 'Suivi installation kits solaires Keur Moussa',
        statut: 'mission',
      },
    ],
    conges_rh: [
      {
        id: 'cg-1',
        personnel_id: 'pers-2',
        type_conge: 'annuel',
        date_debut: `${year}-08-01`,
        date_fin: `${year}-08-15`,
        jours: 15,
        statut: 'approuve',
      },
    ],
    bulletins_paie: [],
    journal_audit: [
      {
        id: 'aud-1',
        acteur_nom: 'Système D-ASSONG',
        role: 'admin',
        action: 'INITIALISATION',
        entite: 'base_locale',
        details: 'Initialisation du coffre local IndexedDB D-ASSONG (SYCEBNL)',
        created_at: new Date().toISOString(),
      },
    ],
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function loadDatabase(): Promise<DAssongDatabase> {
  try {
    const db = await openDb()
    const data = await new Promise<DAssongDatabase | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(KEY_MAIN)
      req.onsuccess = () => resolve(req.result as DAssongDatabase | undefined)
      req.onerror = () => reject(req.error)
    })
    if (data && data.organisation) {
      const seed = createSeedDatabase()
      return {
        ...seed,
        ...data,
        personnel: data.personnel ?? seed.personnel,
        stocks: data.stocks ?? seed.stocks,
        creances_dettes: data.creances_dettes ?? seed.creances_dettes,
        indicateurs_se: data.indicateurs_se ?? seed.indicateurs_se,
        marches_commandes: data.marches_commandes ?? seed.marches_commandes,
        donateurs: data.donateurs ?? seed.donateurs,
        tranches_age: data.tranches_age ?? seed.tranches_age,
        adherents: data.adherents ?? seed.adherents,
        cotisations: data.cotisations ?? seed.cotisations,
        pointages_rh: data.pointages_rh ?? seed.pointages_rh,
        conges_rh: data.conges_rh ?? seed.conges_rh,
        bulletins_paie: data.bulletins_paie ?? seed.bulletins_paie,
      }
    }
    const seed = createSeedDatabase()
    await saveDatabase(seed)
    return seed
  } catch {
    return createSeedDatabase()
  }
}

export async function saveDatabase(data: DAssongDatabase): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(data, KEY_MAIN)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export function withAudit(
  db: DAssongDatabase,
  acteur: string,
  role: string,
  action: string,
  entite: string,
  details: string
): DAssongDatabase {
  const entry: AuditEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    acteur_nom: acteur,
    role,
    action,
    entite,
    details,
    created_at: new Date().toISOString(),
  }
  return {
    ...db,
    journal_audit: [entry, ...db.journal_audit].slice(0, 500),
  }
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'DEV-SERVER'
  let id = window.localStorage.getItem(KEY_DEVICE_ID)
  if (!id) {
    const rand = Math.random().toString(36).slice(2, 10).toUpperCase()
    id = `DEV-${rand}`
    window.localStorage.setItem(KEY_DEVICE_ID, id)
  }
  return id
}

export function getStoredLicenseKey(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(KEY_LICENSE_RAW)
}

export function setStoredLicenseKey(rawKey: string): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(KEY_LICENSE_RAW, rawKey.trim())
}

export function touchLastSeen(): string | null {
  if (typeof window === 'undefined') return null
  const prev = window.localStorage.getItem(KEY_LAST_SEEN)
  const now = new Date().toISOString()
  if (!prev || Date.parse(now) >= Date.parse(prev)) {
    window.localStorage.setItem(KEY_LAST_SEEN, now)
  }
  return prev
}

