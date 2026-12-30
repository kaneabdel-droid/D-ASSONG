import { formatMontantEspace } from './format'
import type { EtatsSycebnlNormal } from './sycebnl'
import type { DAssongDatabase } from './types'

export type ModeNotesAnnexes = 'association_ordre' | 'projet'

export interface NoteAnnexeItem {
  numero: number
  code: string
  titre: string
  commentaire: string
  colonnes?: string[]
  lignes?: string[][]
}

export function genererNotesAnnexesReglementaires(
  db: DAssongDatabase,
  normal: EtatsSycebnlNormal,
  mode: ModeNotesAnnexes
): NoteAnnexeItem[] {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const sumCompte = (prefixes: string[], sens: 'D-C' | 'C-D') =>
    Math.max(
      0,
      db.ecritures_comptables.reduce((acc, e) => {
        if (!prefixes.some((p) => e.compte_sycebnl.startsWith(p))) return acc
        return acc + (sens === 'D-C' ? e.debit - e.credit : e.credit - e.debit)
      }, 0)
    )

  const totalImmoBrut = db.investissements.reduce((s, i) => s + i.valeur_origine, 0)
  const totalImmoAmort = db.investissements.reduce((s, i) => s + i.amortissement_cumule, 0)
  const totalImmoNet = Math.max(0, totalImmoBrut - totalImmoAmort)
  const totalStocks = db.stocks.reduce((s, x) => s + x.quantite_stock * x.cout_unitaire, 0)
  const totalCreances = db.creances_dettes
    .filter((c) => c.type_ecriture === 'creance')
    .reduce((s, c) => s + Math.max(0, c.montant_total - c.montant_regle), 0)
  const totalDettes = db.creances_dettes
    .filter((c) => c.type_ecriture === 'dette')
    .reduce((s, c) => s + Math.max(0, c.montant_total - c.montant_regle), 0)
  const totalSubvAcc = db.subventions.reduce((s, x) => s + x.montant_accorde, 0)
  const totalSubvRecu = db.subventions.reduce((s, x) => s + x.montant_recu, 0)
  const totalDons = db.dotations_dons.reduce((s, x) => s + x.valeur_estimee, 0)
  const totalTreso = db.comptes_tresorerie.reduce((s, c) => s + c.solde_actuel, 0)
  const masseSal = db.personnel.filter((p) => p.statut === 'actif').reduce((s, p) => s + p.salaire_brut, 0)
  const cotDues = db.cotisations.reduce((s, c) => s + c.montant_du, 0)
  const cotPayees = db.cotisations.reduce((s, c) => s + c.montant_paye, 0)

  if (mode === 'projet') {
    // 24 NOTES ANNEXES — PROJETS & PROGRAMMES DE DÉVELOPPEMENT (SYCEBNL)
    return [
      {
        numero: 1,
        code: 'Note 1',
        titre: 'Présentation du Projet / Programme, Bailleurs & Cadre Institutionnel',
        commentaire: `${db.organisation.nom} (${db.organisation.sigle || '—'}) — Exercice ${db.organisation.exercice_courant}. ${db.programmes.length} programme(s) et ${db.projets.length} projet(s) actifs.`,
        colonnes: ['Code', 'Projet', 'Responsable', 'Zone', 'Budget total'],
        lignes: db.projets.map((p) => [p.code, p.nom, p.responsable, p.zone_intervention, fmt(p.budget_total)]),
      },
      {
        numero: 2,
        code: 'Note 2',
        titre: 'Référentiel, Règles & Méthodes Comptables du Projet',
        commentaire: `Comptabilité d’engagement selon le SYCEBNL (${db.organisation.regime_sycebnl.toUpperCase()}). Coût historique, amortissement linéaire, rattachement des tirages bailleurs à l’exercice.`,
      },
      {
        numero: 3,
        code: 'Note 3',
        titre: 'Immobilisations & Équipements acquis sur financement du Projet',
        commentaire: `Brut : ${fmt(totalImmoBrut)} · Amortissements cumulés : ${fmt(totalImmoAmort)} · VNC : ${fmt(totalImmoNet)}.`,
        colonnes: ['Code', 'Désignation', 'Catégorie', 'Brut', 'Amort.', 'VNC'],
        lignes: db.investissements.map((i) => [
          i.code_immo,
          i.designation,
          i.categorie,
          fmt(i.valeur_origine),
          fmt(i.amortissement_cumule),
          fmt(Math.max(0, i.valeur_origine - i.amortissement_cumule)),
        ]),
      },
      {
        numero: 4,
        code: 'Note 4',
        titre: 'Stocks, Kits Bénéficiaires & Intrants du Projet',
        commentaire: `Valorisation totale des stocks en magasin : ${fmt(totalStocks)} (${db.stocks.length} référence(s)).`,
        colonnes: ['Code', 'Article', 'Magasin', 'Quantité', 'Valorisation'],
        lignes: db.stocks.map((s) => [s.code, s.designation, s.magasin, `${s.quantite_stock} ${s.unite}`, fmt(s.quantite_stock * s.cout_unitaire)]),
      },
      {
        numero: 5,
        code: 'Note 5',
        titre: 'Avances, Créances Bailleurs & Comptes de Tiers',
        commentaire: `Subventions restant à encaisser : ${fmt(Math.max(0, totalSubvAcc - totalSubvRecu))} · Autres créances : ${fmt(totalCreances)}.`,
      },
      {
        numero: 6,
        code: 'Note 6',
        titre: 'Trésorerie du Projet (Comptes Désignés & Caisses)',
        commentaire: `Trésorerie consolidée de clôture : ${fmt(totalTreso)}.`,
        colonnes: ['Code', 'Intitulé compte', 'Type', 'Ouverture', 'Clôture'],
        lignes: db.comptes_tresorerie.map((c) => [c.code, c.intitule, c.type_compte, fmt(c.solde_initial), fmt(c.solde_actuel)]),
      },
      {
        numero: 7,
        code: 'Note 7',
        titre: 'Fonds de Financement reçus des Bailleurs & Contreparties',
        commentaire: `Total conventions accordées : ${fmt(totalSubvAcc)} · Montant encaissé : ${fmt(totalSubvRecu)}.`,
      },
      {
        numero: 8,
        code: 'Note 8',
        titre: 'Fonds Affectés / Engagés non encore utilisés en fin d’exercice',
        commentaire: `Fonds dédiés / affectés comptabilisés (comptes 167/19) : ${fmt(sumCompte(['167', '19'], 'C-D'))}.`,
      },
      {
        numero: 9,
        code: 'Note 9',
        titre: 'Dettes Fournisseurs, Retenues de Garantie & Passif Circulant',
        commentaire: `Dettes fournisseurs et tiers restant à régler : ${fmt(totalDettes)}.`,
        colonnes: ['Tiers', 'Objet', 'Échéance', 'Total', 'Reste à payer'],
        lignes: db.creances_dettes
          .filter((c) => c.type_ecriture === 'dette')
          .map((d) => [d.tiers, d.objet, d.date_echeance, fmt(d.montant_total), fmt(Math.max(0, d.montant_total - d.montant_regle))]),
      },
      {
        numero: 10,
        code: 'Note 10',
        titre: 'Emplois & Dépenses par Activité / Composante du Projet',
        commentaire: `${db.activites.length} activité(s) suivie(s) · Budget total alloué aux activités : ${fmt(db.activites.reduce((s, a) => s + a.budget_alloue, 0))}.`,
      },
      {
        numero: 11,
        code: 'Note 11',
        titre: 'Subventions & Conventions Bailleurs de l’Exercice',
        commentaire: `Détail des conventions et taux de décaissement bailleurs.`,
        colonnes: ['Convention', 'Intitulé', 'Accordé', 'Encaissé', 'Reste'],
        lignes: normal.notesAnnexes.subventions.map((s) => [s.ref, s.intitule, fmt(s.accorde), fmt(s.recu), fmt(s.reste)]),
      },
      {
        numero: 12,
        code: 'Note 12',
        titre: 'Contributions des Bénéficiaires & Cofinancements Locaux',
        commentaire: `Dons, apports et cofinancements locaux mobilisés : ${fmt(totalDons)}.`,
      },
      {
        numero: 13,
        code: 'Note 13',
        titre: 'Achats de Biens, Kits & Prestations pour Bénéficiaires (Cpte 60/65)',
        commentaire: `Achats & fournitures : ${fmt(sumCompte(['60'], 'D-C'))} · Aides & appuis directs : ${fmt(sumCompte(['65'], 'D-C'))}.`,
      },
      {
        numero: 14,
        code: 'Note 14',
        titre: 'Frais de Fonctionnement, Missions, Ateliers & Formations (Cpte 61-63)',
        commentaire: `Services extérieurs et frais opérationnels de terrain : ${fmt(sumCompte(['61', '62', '63'], 'D-C'))}.`,
      },
      {
        numero: 15,
        code: 'Note 15',
        titre: 'Charges de Personnel affecté au Projet & Consultants (Cpte 66)',
        commentaire: `Effectif actif : ${db.personnel.length} · Masse salariale mensuelle : ${fmt(masseSal)} · Charges comptabilisées (66) : ${fmt(sumCompte(['66'], 'D-C'))}.`,
      },
      {
        numero: 16,
        code: 'Note 16',
        titre: 'Dotations aux Amortissements & Dépréciations du Projet (Cpte 68)',
        commentaire: `Dotations comptabilisées de l’exercice : ${fmt(sumCompte(['68'], 'D-C'))}.`,
      },
      {
        numero: 17,
        code: 'Note 17',
        titre: 'Tableau Emplois / Ressources du Projet',
        commentaire: `Total Ressources : ${fmt(normal.compteResultat.totalRessources)} · Total Emplois : ${fmt(normal.compteResultat.totalEmplois)} · Solde : ${fmt(normal.compteResultat.excedentOuDeficit)}.`,
      },
      {
        numero: 18,
        code: 'Note 18',
        titre: 'Tableau de Réconciliation des Comptes Désignés / Spéciaux',
        commentaire: `Ouverture : ${fmt(normal.fluxTresorerie.tresorerieOuverture)} · Variation nette : ${fmt(normal.fluxTresorerie.variationTresorerie)} · Clôture : ${fmt(normal.fluxTresorerie.tresorerieCloture)}.`,
      },
      {
        numero: 19,
        code: 'Note 19',
        titre: 'État Comparatif Budget Prévu vs Réalisations (Suivi Budgétaire)',
        commentaire: `Suivi d’exécution budgétaire par projet.`,
        colonnes: ['Projet', 'Prévu', 'Décaissé', 'Disponible', 'Taux'],
        lignes: normal.notesAnnexes.suiviBudgetaire.map((b) => [`${b.code} — ${b.projet}`, fmt(b.prevu), fmt(b.decaisse), fmt(b.disponible), `${b.taux}%`]),
      },
      {
        numero: 20,
        code: 'Note 20',
        titre: 'État des Demandes de Fonds (DRF) & Décaissements',
        commentaire: `${db.demandes_fonds.length} demande(s) de fonds enregistrée(s) · Total décaissé : ${fmt(db.demandes_fonds.filter((d) => d.statut === 'decaissee').reduce((s, d) => s + d.montant_demande, 0))}.`,
      },
      {
        numero: 21,
        code: 'Note 21',
        titre: 'État des Marchés, Appels d’Offres & Commandes Passées',
        commentaire: `${db.marches_commandes.length} procédure(s) de passation de marchés enregistrée(s).`,
        colonnes: ['Réf.', 'Procédure', 'Objet', 'Attributaire', 'Montant'],
        lignes: db.marches_commandes.map((m) => [m.reference, m.type_procedure, m.objet, m.attributaire || '—', fmt(m.montant_attribue || m.budget_estime)]),
      },
      {
        numero: 22,
        code: 'Note 22',
        titre: 'Contributions en Nature & Valorisation des Apports Non Monétaires',
        commentaire: `Dons en nature et bénévolat valorisés : ${fmt(db.dotations_dons.filter((d) => d.type_apport !== 'don_numeraire').reduce((s, d) => s + d.valeur_estimee, 0))}.`,
      },
      {
        numero: 23,
        code: 'Note 23',
        titre: 'Engagements Hors Bilan, Marchés en Cours & Événements Post-Clôture',
        commentaire: `Aucun litige majeur signalé à la clôture de l’exercice ${db.organisation.exercice_courant}. Engagements marchés ouverts suivis en Note 21.`,
      },
      {
        numero: 24,
        code: 'Note 24',
        titre: 'Synthèse Physique, Indicateurs S&E & Bénéficiaires Atteints',
        commentaire: `${db.beneficiaires.length} bénéficiaire(s) enregistré(s) · ${db.indicateurs_se.length} indicateur(s) S&E suivi(s).`,
        colonnes: ['Code', 'Indicateur S&E', 'Cible', 'Atteint', 'Taux'],
        lignes: db.indicateurs_se.map((i) => [
          i.code,
          i.intitule,
          `${i.valeur_cible} ${i.unite}`,
          `${i.valeur_atteinte} ${i.unite}`,
          `${i.valeur_cible > 0 ? Math.round((i.valeur_atteinte / i.valeur_cible) * 100) : 0}%`,
        ]),
      },
    ]
  }

  // 35 NOTES ANNEXES — ASSOCIATIONS, ONG, FONDATIONS & ORDRES PROFESSIONNELS (SYCEBNL)
  return [
    {
      numero: 1,
      code: 'Note 1',
      titre: 'Dettes Garanties par des Sûretés Réelles & Engagements Financiers',
      commentaire: `Engagements financiers garantis : 0 ${db.organisation.devise} (aucune sûreté réelle consentie à la clôture).`,
    },
    {
      numero: 2,
      code: 'Note 2',
      titre: 'Informations Obligatoires, Identification & Référentiel Comptable',
      commentaire: `${db.organisation.nom} (${db.organisation.sigle || '—'}) · Type : ${db.organisation.type_structure.toUpperCase()} · Récépissé : ${db.organisation.numero_recepisse || '—'} · Exercice ${db.organisation.exercice_courant} · SYCEBNL (${db.organisation.regime_sycebnl.toUpperCase()}).`,
    },
    {
      numero: 3,
      code: 'Note 3A',
      titre: 'Immobilisations Brutes (Incorporelles, Corporelles & Financières)',
      commentaire: `Total valeur brute des immobilisations : ${fmt(totalImmoBrut)}.`,
      colonnes: ['Code', 'Désignation', 'Catégorie', 'Valeur brute'],
      lignes: db.investissements.map((i) => [i.code_immo, i.designation, i.categorie, fmt(i.valeur_origine)]),
    },
    {
      numero: 4,
      code: 'Note 3B',
      titre: 'Biens Pris en Location-Acquisition / Crédit-Bail',
      commentaire: `Aucun contrat de location-acquisition actif à la clôture de l’exercice.`,
    },
    {
      numero: 5,
      code: 'Note 3C',
      titre: 'Immobilisations — Amortissements & Dépréciations',
      commentaire: `Amortissements cumulés : ${fmt(totalImmoAmort)} · Valeur Nette Comptable : ${fmt(totalImmoNet)}.`,
      colonnes: ['Code', 'Désignation', 'Durée', 'Amort. cumulé', 'VNC'],
      lignes: db.investissements.map((i) => [
        i.code_immo,
        i.designation,
        `${i.duree_amortissement_ans} ans`,
        fmt(i.amortissement_cumule),
        fmt(Math.max(0, i.valeur_origine - i.amortissement_cumule)),
      ]),
    },
    {
      numero: 6,
      code: 'Note 3D',
      titre: 'Immobilisations — Plus-Values & Moins-Values de Cession',
      commentaire: `Aucune cession d’immobilisation enregistrée sur l’exercice ${db.organisation.exercice_courant}.`,
    },
    {
      numero: 7,
      code: 'Note 4',
      titre: 'Immobilisations Financières (Titres, Dépôts & Cautionnements)',
      commentaire: `Solde des comptes d’immobilisations financières (Classe 26/27) : ${fmt(sumCompte(['26', '27'], 'D-C'))}.`,
    },
    {
      numero: 8,
      code: 'Note 5',
      titre: 'Actif Circulant & Stocks (Kits, Intrants & Fournitures)',
      commentaire: `Valorisation totale des stocks : ${fmt(totalStocks)} (${db.stocks.length} article(s)).`,
      colonnes: ['Code', 'Désignation', 'Quantité', 'Coût unitaire', 'Valorisation'],
      lignes: db.stocks.map((s) => [s.code, s.designation, `${s.quantite_stock} ${s.unite}`, fmt(s.cout_unitaire), fmt(s.quantite_stock * s.cout_unitaire)]),
    },
    {
      numero: 9,
      code: 'Note 6',
      titre: 'Créances Bailleurs, Usagers, Adhérents & Clients (Classe 41)',
      commentaire: `Subventions à recevoir : ${fmt(Math.max(0, totalSubvAcc - totalSubvRecu))} · Créances tiers : ${fmt(totalCreances)} · Cotisations à recouvrer : ${fmt(Math.max(0, cotDues - cotPayees))}.`,
    },
    {
      numero: 10,
      code: 'Note 7',
      titre: 'Autres Créances & Comptes de Régularisation Actif (42-47)',
      commentaire: `Solde débiteur des comptes 42 à 47 : ${fmt(sumCompte(['42', '43', '44', '45', '46', '47'], 'D-C'))}.`,
    },
    {
      numero: 11,
      code: 'Note 8',
      titre: 'Trésorerie-Actif & Disponibilités (Banques, Caisses, Mobile Money)',
      commentaire: `Total disponibilités à la clôture : ${fmt(totalTreso)}.`,
      colonnes: ['Code', 'Compte', 'Type', 'Solde initial', 'Solde clôture'],
      lignes: db.comptes_tresorerie.map((c) => [c.code, c.intitule, c.type_compte, fmt(c.solde_initial), fmt(c.solde_actuel)]),
    },
    {
      numero: 12,
      code: 'Note 9',
      titre: 'Écarts de Conversion (Actif & Passif)',
      commentaire: `Écarts de conversion constatés en devises : 0 ${db.organisation.devise}.`,
    },
    {
      numero: 13,
      code: 'Note 10',
      titre: 'Fonds Associatifs & Dotations Sans Droit de Reprise (Cpte 10)',
      commentaire: `Fonds associatifs comptabilisés (compte 10) : ${fmt(sumCompte(['10'], 'C-D'))}.`,
    },
    {
      numero: 14,
      code: 'Note 11',
      titre: 'Fonds Associatifs Avec Droit de Reprise & Réserves (Cpte 11/12)',
      commentaire: `Réserves et reports à nouveau (comptes 11/12) : ${fmt(sumCompte(['11', '12'], 'C-D'))}.`,
    },
    {
      numero: 15,
      code: 'Note 12',
      titre: 'Subventions d’Investissement & Fonds Affectés (Cpte 14)',
      commentaire: `Subventions d’équipement et d’investissement : ${fmt(sumCompte(['14'], 'C-D'))}.`,
    },
    {
      numero: 16,
      code: 'Note 13',
      titre: 'Provisions pour Risques & Charges et Fonds Dédiés (Cpte 167/19)',
      commentaire: `Provisions et fonds dédiés non encore consommés : ${fmt(sumCompte(['167', '19'], 'C-D'))}.`,
    },
    {
      numero: 17,
      code: 'Note 14',
      titre: 'Dettes Financières & Ressources Assimilées (Cpte 16)',
      commentaire: `Emprunts et dettes financières assimilées : ${fmt(sumCompte(['16'], 'C-D'))}.`,
    },
    {
      numero: 18,
      code: 'Note 15',
      titre: 'Passif Circulant — Fournisseurs & Comptes Rattachés (Cpte 40)',
      commentaire: `Dettes fournisseurs et tiers : ${fmt(totalDettes)} (solde compte 40 : ${fmt(sumCompte(['40'], 'C-D'))}).`,
    },
    {
      numero: 19,
      code: 'Note 16A',
      titre: 'Dettes Fiscales & Sociales (Cpte 43/44)',
      commentaire: `Dettes sociales et fiscales à la clôture : ${fmt(sumCompte(['43', '44'], 'C-D'))}.`,
    },
    {
      numero: 20,
      code: 'Note 16B',
      titre: 'Autres Dettes & Comptes de Régularisation Passif (Cpte 42/46/47)',
      commentaire: `Autres dettes et produits constatés d’avance : ${fmt(sumCompte(['42', '46', '47'], 'C-D'))}.`,
    },
    {
      numero: 21,
      code: 'Note 17',
      titre: 'Cotisations des Membres, Adhérents & Prestations (Cpte 756/70)',
      commentaire: `Cotisations comptabilisées : ${fmt(sumCompte(['756', '70'], 'C-D'))} · Adhérents : ${db.adherents.length}.`,
    },
    {
      numero: 22,
      code: 'Note 18',
      titre: 'Subventions d’Exploitation & Concours Publics (Cpte 71)',
      commentaire: `Subventions d’exploitation enregistrées : ${fmt(sumCompte(['71'], 'C-D'))}.`,
    },
    {
      numero: 23,
      code: 'Note 19',
      titre: 'Dons, Legs, Libéralités & Autres Ressources (Cpte 754/758)',
      commentaire: `Total dotations & dons enregistrés : ${fmt(totalDons)} · Compte 754/758 : ${fmt(sumCompte(['754', '758'], 'C-D'))}.`,
      colonnes: ['Reçu N°', 'Type', 'Donateur', 'Affectation', 'Valeur'],
      lignes: db.dotations_dons.map((d) => [d.recu_fiscal_numero, d.type_apport, d.donateur, d.affectation, fmt(d.valeur_estimee)]),
    },
    {
      numero: 24,
      code: 'Note 20',
      titre: 'Reprises de Provisions, de Fonds Dédiés & Transferts de Charges (Cpte 79)',
      commentaire: `Reprises et transferts de charges : ${fmt(sumCompte(['79'], 'C-D'))}.`,
    },
    {
      numero: 25,
      code: 'Note 21',
      titre: 'Achats Consommés & Variations de Stocks (Cpte 60)',
      commentaire: `Total achats et consommations de l’exercice : ${fmt(sumCompte(['60'], 'D-C'))}.`,
    },
    {
      numero: 26,
      code: 'Note 22',
      titre: 'Services Extérieurs & Frais de Fonctionnement (Cpte 61/62/63)',
      commentaire: `Loyers, missions, formations, honoraires et autres services : ${fmt(sumCompte(['61', '62', '63'], 'D-C'))}.`,
    },
    {
      numero: 27,
      code: 'Note 23',
      titre: 'Charges de Personnel, Effectifs & Volontaires (Cpte 66)',
      commentaire: `Effectif actif : ${db.personnel.filter((p) => p.statut === 'actif').length} · Masse salariale mensuelle : ${fmt(masseSal)} · Total charges 66 : ${fmt(sumCompte(['66'], 'D-C'))}.`,
    },
    {
      numero: 28,
      code: 'Note 24',
      titre: 'Impôts, Taxes & Versements Assimilés (Cpte 64)',
      commentaire: `Impôts et taxes comptabilisés : ${fmt(sumCompte(['64'], 'D-C'))}.`,
    },
    {
      numero: 29,
      code: 'Note 25',
      titre: 'Subventions Accordées, Aides, Bourses & Secours (Cpte 65)',
      commentaire: `Aides directes aux bénéficiaires et subventions reversées : ${fmt(sumCompte(['65'], 'D-C'))}.`,
    },
    {
      numero: 30,
      code: 'Note 26',
      titre: 'Dotations aux Amortissements, Provisions & Fonds Dédiés (Cpte 68)',
      commentaire: `Dotations comptabilisées de l’exercice : ${fmt(sumCompte(['68'], 'D-C'))}.`,
    },
    {
      numero: 31,
      code: 'Note 27',
      titre: 'Charges & Produits Financiers (Cpte 67/77)',
      commentaire: `Produits financiers : ${fmt(sumCompte(['77'], 'C-D'))} · Charges financières : ${fmt(sumCompte(['67'], 'D-C'))}.`,
    },
    {
      numero: 32,
      code: 'Note 28',
      titre: 'Charges & Produits Hors Activités Ordinaires — HAO (Cpte 81-88)',
      commentaire: `Produits HAO : ${fmt(sumCompte(['82', '84', '86', '88'], 'C-D'))} · Charges HAO : ${fmt(sumCompte(['81', '83', '85', '87'], 'D-C'))}.`,
    },
    {
      numero: 33,
      code: 'Note 29',
      titre: 'Tableau de Détermination de l’Excédent ou Déficit Net',
      commentaire: `Ressources : ${fmt(normal.compteResultat.totalRessources)} · Emplois : ${fmt(normal.compteResultat.totalEmplois)} · Résultat net : ${fmt(normal.compteResultat.excedentOuDeficit)}.`,
    },
    {
      numero: 34,
      code: 'Note 30',
      titre: 'Contributions Volontaires en Nature (Bénévolat & Dons en Nature)',
      commentaire: `Apports en nature et volontariat valorisés : ${fmt(db.dotations_dons.filter((d) => d.type_apport !== 'don_numeraire').reduce((s, d) => s + d.valeur_estimee, 0))}.`,
    },
    {
      numero: 35,
      code: 'Note 31',
      titre: 'Tableau d’Exécution Budgétaire par Projet & Programme',
      commentaire: `${db.projets.length} projet(s) suivi(s) · Total budget prévu : ${fmt(normal.notesAnnexes.suiviBudgetaire.reduce((s, b) => s + b.prevu, 0))}.`,
      colonnes: ['Projet', 'Budget prévu', 'Décaissé', 'Disponible', 'Taux'],
      lignes: normal.notesAnnexes.suiviBudgetaire.map((b) => [`${b.code} — ${b.projet}`, fmt(b.prevu), fmt(b.decaisse), fmt(b.disponible), `${b.taux}%`]),
    },
    {
      numero: 36,
      code: 'Note 32',
      titre: 'État des Conventions Bailleurs & Subventions à Recevoir',
      commentaire: `${db.subventions.length} convention(s) · Accordé : ${fmt(totalSubvAcc)} · Encaissé : ${fmt(totalSubvRecu)}.`,
      colonnes: ['Convention', 'Intitulé', 'Accordé', 'Encaissé', 'Reste'],
      lignes: normal.notesAnnexes.subventions.map((s) => [s.ref, s.intitule, fmt(s.accorde), fmt(s.recu), fmt(s.reste)]),
    },
    {
      numero: 37,
      code: 'Note 33',
      titre: 'État des Membres, Adhérents & Recouvrement des Cotisations',
      commentaire: `${db.adherents.length} adhérent(s) · Cotisations dues : ${fmt(cotDues)} · Encaissées : ${fmt(cotPayees)} (taux : ${cotDues > 0 ? Math.round((cotPayees / cotDues) * 100) : 0}%).`,
    },
    {
      numero: 38,
      code: 'Note 34',
      titre: 'Événements Postérieurs à la Clôture & Litiges Éventuels',
      commentaire: `Aucun événement significatif postérieur à la clôture de l’exercice ${db.organisation.exercice_courant} susceptible de remettre en cause la continuité d’exploitation.`,
    },
    {
      numero: 39,
      code: 'Note 35',
      titre: 'Fiche de Synthèse des Indicateurs Financiers & Gouvernance',
      commentaire: `Trésorerie nette : ${fmt(totalTreso)} · Immobilisations nettes : ${fmt(totalImmoNet)} · Dettes : ${fmt(totalDettes)} · Résultat net : ${fmt(normal.compteResultat.excedentOuDeficit)}.`,
    },
  ]
}
