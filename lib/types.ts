export type RoleUtilisateur = 'admin' | 'direction' | 'comptable' | 'chef_projet' | 'bailleur_lecture' | 'agent_terrain'

export interface OrganisationConfig {
  id: string
  nom: string
  sigle: string
  type_structure: 'association' | 'ong' | 'fondation' | 'reseau' | 'ordre_professionnel' | 'projet_developpement'
  regime_sycebnl: 'normal' | 'smt'
  numero_recepisse: string
  pays: string
  devise: string
  referentiel_code?: 'OHADA' | 'MA' | 'MR' | 'NG' | 'GH'
  adresse: string
  telephone: string
  email: string
  exercice_courant: number
  greffe?: string
  numero_rccm?: string
  numero_repertoire?: string
  numero_caisse_sociale?: string
  code_activite?: string
  ville?: string
  boite_postale?: string
  activite_principale?: string
  personne_contact?: string
  expert_comptable?: string
  commissaires_comptes?: string
  signataire_nom?: string
  signataire_qualite?: string
}

export interface UtilisateurLocal {
  id: string
  nom_complet: string
  identifiant: string
  telephone: string
  role: RoleUtilisateur
  pin_hash: string
  actif: boolean
  created_at: string
}

export interface Partenaire {
  id: string
  nom: string
  type_partenaire: 'bailleur' | 'technique' | 'ong_partenaire' | 'mecene' | 'etat' | (string & {})
  pays: string
  email: string
  telephone: string
  referent: string
  notes: string
}

export interface Programme {
  id: string
  code: string
  nom: string
  objectif_global: string
  date_debut: string
  date_fin: string
  statut: 'planifie' | 'en_cours' | 'cloture'
}

export interface Projet {
  id: string
  programme_id: string
  code: string
  nom: string
  responsable: string
  zone_intervention: string
  date_debut: string
  date_fin: string
  budget_total: number
  statut: 'planifie' | 'en_cours' | 'suspendu' | 'cloture'
}

export interface Subvention {
  id: string
  bailleur_id: string
  projet_id: string
  reference_convention: string
  intitule: string
  montant_accorde: number
  montant_recu: number
  date_signature: string
  date_echeance: string
  conditions: string
  statut: 'negotiation' | 'active' | 'cloturee'
}

export interface LigneBudgetaire {
  id: string
  projet_id: string
  exercice: number
  code_ligne: string
  rubrique: string
  categorie: 'personnel' | 'equipement' | 'activites' | 'fonctionnement' | 'suivi_evaluation'
  montant_prevu: number
  montant_engage: number
  montant_decaisse: number
}

export interface DemandeFonds {
  id: string
  projet_id: string
  ligne_budgetaire_id: string
  reference: string
  objet: string
  montant_demande: number
  demandeur: string
  beneficiaire_paiement: string
  beneficiaire_id?: string
  date_demande: string
  urgence: 'normale' | 'urgente' | 'critique'
  statut: 'brouillon' | 'soumise' | 'validee_technique' | 'approuvee_finance' | 'decaissee' | 'rejetee'
  motif_rejet?: string
  valide_par?: string
}

export interface CompteTresorerie {
  id: string
  code: string
  intitule: string
  type_compte: 'caisse' | 'banque' | 'mobile_money'
  numero_compte: string
  solde_initial: number
  solde_actuel: number
}

export interface MouvementTresorerie {
  id: string
  compte_id: string
  projet_id: string
  subvention_id?: string
  demande_fonds_id?: string
  date_operation: string
  type_mouvement: 'encaissement' | 'decaissement'
  categorie: string
  libelle: string
  reference_piece: string
  mode_paiement: 'especes' | 'virement' | 'cheque' | 'wave' | 'orange_money' | 'autre'
  montant: number
}

export interface EcritureComptable {
  id: string
  exercice: number
  date_ecriture: string
  journal: 'AC' | 'VT' | 'BQ' | 'CA' | 'OD' | 'AN'
  numero_piece: string
  compte_sycebnl: string
  libelle_compte: string
  libelle_ecriture: string
  debit: number
  credit: number
  projet_id?: string
}

export interface Investissement {
  id: string
  projet_id: string
  beneficiaire_id?: string
  code_immo: string
  designation: string
  categorie: 'terrain' | 'batiment' | 'materiel_transport' | 'materiel_informatique' | 'mobilier' | 'equipement_projet' | (string & {})
  date_acquisition: string
  valeur_origine: number
  duree_amortissement_ans: number
  amortissement_cumule: number
  financement: string
  localisation: string
  etat: 'neuf' | 'bon' | 'a_reparer' | 'reforme'
}

export interface DotationDon {
  id: string
  projet_id: string
  partenaire_id?: string
  beneficiaire_id?: string
  type_apport: 'don_numeraire' | 'don_nature' | 'dotation_fonds_associatif' | 'subvention_equipement' | 'mecenat_competence'
  donateur: string
  date_reception: string
  valeur_estimee: number
  description: string
  affectation: string
  recu_fiscal_numero: string
}

export interface Activite {
  id: string
  projet_id: string
  code: string
  type_activite: 'formation' | 'accompagnement' | 'coaching' | 'atelier' | 'sensibilisation' | 'distribution' | (string & {})
  titre: string
  lieu: string
  date_debut: string
  date_fin: string
  formateur_coach: string
  budget_alloue: number
  cout_reel: number
  nb_participants_prevus: number
  nb_participants_reels: number
  statut: 'planifiee' | 'en_cours' | 'realisee' | 'annulee'
  compte_rendu: string
  liste_participants_nom?: string
  liste_participants_type?: 'pdf' | 'png'
  liste_participants_data?: string
  beneficiaire_ids?: string[]
}

export interface Beneficiaire {
  id: string
  projet_id: string
  code: string
  nom_complet: string
  type_beneficiaire: 'individu' | 'menage' | 'groupement' | 'cooperative' | 'ecole' | 'centre_sante' | (string & {})
  genre: 'F' | 'M' | 'Mixte'
  age?: number
  telephone: string
  localite: string
  vulnerabilite: string
  date_inscription: string
  statut: 'actif' | 'sorti' | 'suspendu'
}

export interface TrancheAge {
  id: string
  label: string
  min: number
  max: number | null
}

export interface Adherent {
  id: string
  numero_membre: string
  nom_complet: string
  genre: 'F' | 'M'
  age?: number
  telephone: string
  email: string
  qualite: 'fondateur' | 'actif' | 'bienfaiteur' | 'honoraire'
  date_adhesion: string
  statut: 'actif' | 'suspendu' | 'demissionnaire'
}

export interface Cotisation {
  id: string
  adherent_id: string
  annee: number
  periode: string
  montant_du: number
  montant_paye: number
  date_paiement: string
  mode_paiement: 'especes' | 'wave' | 'orange_money' | 'virement'
  recu_numero: string
  statut: 'a_jour' | 'partiel' | 'en_retard'
}

export interface PointageRH {
  id: string
  personnel_id: string
  projet_id?: string
  date_pointage: string
  heures_travaillees: number
  tache: string
  statut: 'present' | 'mission' | 'absent' | 'conge'
}

export interface CongeRH {
  id: string
  personnel_id: string
  type_conge: 'annuel' | 'maladie' | 'maternite' | 'mission' | 'sans_solde'
  date_debut: string
  date_fin: string
  jours: number
  statut: 'demande' | 'approuve' | 'refuse'
}

export interface BulletinPaie {
  id: string
  personnel_id: string
  periode: string // YYYY-MM
  referentiel: 'OHADA' | 'MA' | 'MR' | 'NG' | 'GH'
  salaire_brut: number
  primes: number
  cotisation_salariale: number
  impot_revenu: number
  cotisation_patronale: number
  net_a_payer: number
  date_edition: string
}

export interface AuditEntry {
  id: string
  acteur_nom: string
  role: string
  action: string
  entite: string
  details: string
  created_at: string
}

export interface PersonnelMembre {
  id: string
  matricule: string
  nom_complet: string
  poste: string
  departement: string
  type_contrat: 'CDI' | 'CDD' | 'Consultant' | 'Volontaire' | 'Stage'
  date_embauche: string
  salaire_brut: number
  telephone: string
  statut: 'actif' | 'conge' | 'termine'
}

export interface ArticleStock {
  id: string
  code: string
  designation: string
  categorie: 'fournitures' | 'kits_beneficiaires' | 'intrants' | 'medicaments' | 'equipement' | (string & {})
  unite: string
  quantite_stock: number
  seuil_alerte: number
  cout_unitaire: number
  magasin: string
}

export interface CreanceDette {
  id: string
  type_ecriture: 'creance' | 'dette'
  tiers: string
  objet: string
  projet_id?: string
  date_emission: string
  date_echeance: string
  montant_total: number
  montant_regle: number
  statut: 'en_cours' | 'partiel' | 'regle'
}

export interface IndicateurSuiviEval {
  id: string
  programme_id?: string
  projet_id?: string
  code: string
  intitule: string
  unite: string
  valeur_reference: number
  valeur_cible: number
  valeur_atteinte: number
  source_verification: string
  responsable: string
}

export interface AppelOffreMarche {
  id: string
  reference: string
  type_procedure: 'appel_offres' | 'demande_cotation' | 'gre_a_gre' | 'bon_commande'
  objet: string
  projet_id?: string
  date_publication: string
  date_cloture: string
  budget_estime: number
  attributaire: string
  montant_attribue: number
  statut: 'ouvert' | 'evaluation' | 'attribue' | 'commande_emise' | 'livre' | 'annule'
}

export interface Donateur {
  id: string
  code: string
  nom: string
  type_donateur: 'particulier' | 'entreprise' | 'fondation' | 'diaspora' | 'institution' | (string & {})
  pays: string
  telephone: string
  email: string
  adresse: string
  notes: string
}

export interface LigneBilanOuverture {
  id: string
  cote: 'actif' | 'passif'
  compte: string
  libelle: string
  montant_brut: number
  amort_provision: number
  montant_net: number
}

export interface AttributionBeneficiaire {
  id: string
  date_attribution: string
  beneficiaire_id: string
  projet_id: string
  categorie: 'investissement' | 'fonds_roulement' | 'don' | 'activite' | 'autre'
  libelle: string
  quantite: number
  montant: number
  reference?: string
}

export interface ListeOption {
  value: string
  label: string
}

export interface ReferentielsListes {
  types_activite: ListeOption[]
  types_beneficiaire: ListeOption[]
  types_partenaire: ListeOption[]
  types_stock: ListeOption[]
  types_donateur: ListeOption[]
  types_investissement: ListeOption[]
}

export interface DAssongDatabase {
  version: number
  organisation: OrganisationConfig
  referentiels_listes?: ReferentielsListes
  utilisateurs: UtilisateurLocal[]
  partenaires: Partenaire[]
  programmes: Programme[]
  projets: Projet[]
  subventions: Subvention[]
  lignes_budgetaires: LigneBudgetaire[]
  demandes_fonds: DemandeFonds[]
  comptes_tresorerie: CompteTresorerie[]
  mouvements_tresorerie: MouvementTresorerie[]
  ecritures_comptables: EcritureComptable[]
  bilan_ouverture?: LigneBilanOuverture[]
  investissements: Investissement[]
  dotations_dons: DotationDon[]
  activites: Activite[]
  beneficiaires: Beneficiaire[]
  attributions?: AttributionBeneficiaire[]
  personnel: PersonnelMembre[]
  stocks: ArticleStock[]
  creances_dettes: CreanceDette[]
  indicateurs_se: IndicateurSuiviEval[]
  marches_commandes: AppelOffreMarche[]
  donateurs: Donateur[]
  tranches_age: TrancheAge[]
  adherents: Adherent[]
  cotisations: Cotisation[]
  pointages_rh: PointageRH[]
  conges_rh: CongeRH[]
  bulletins_paie: BulletinPaie[]
  journal_audit: AuditEntry[]
}

