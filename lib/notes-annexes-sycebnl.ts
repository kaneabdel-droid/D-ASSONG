import { formatMontantEspace } from './format'
import type { EtatsSycebnlNormal } from './sycebnl'
import type { DAssongDatabase } from './types'

export type ModeNotesAnnexes = 'association_ordre' | 'projet'

export interface NoteAnnexeItem {
  numero: number
  code: string
  titre: string
  commentaire: string
  hasData: boolean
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
  const totalDonsNature = db.dotations_dons.filter((d) => d.type_apport !== 'don_numeraire').reduce((s, d) => s + d.valeur_estimee, 0)
  const totalTreso = db.comptes_tresorerie.reduce((s, c) => s + c.solde_actuel, 0)
  const masseSal = db.personnel.filter((p) => p.statut === 'actif').reduce((s, p) => s + p.salaire_brut, 0)
  const cotDues = db.cotisations.reduce((s, c) => s + c.montant_du, 0)
  const cotPayees = db.cotisations.reduce((s, c) => s + c.montant_paye, 0)

  if (mode === 'projet') {
    const budActivites = db.activites.reduce((s, a) => s + a.budget_alloue, 0)
    const totalDrfDec = db.demandes_fonds.filter((d) => d.statut === 'decaissee').reduce((s, d) => s + d.montant_demande, 0)
    const c60 = sumCompte(['60'], 'D-C')
    const c65 = sumCompte(['65'], 'D-C')
    const c61_63 = sumCompte(['61', '62', '63'], 'D-C')
    const c66 = sumCompte(['66'], 'D-C')
    const c68 = sumCompte(['68'], 'D-C')
    const c167_19 = sumCompte(['167', '19'], 'C-D')
    const dettesRows = db.creances_dettes.filter((c) => c.type_ecriture === 'dette')

    // NOTES 1 À 24 — PROJETS & PROGRAMMES DE DÉVELOPPEMENT (SYCEBNL)
    return [
      {
        numero: 1,
        code: 'Note 1',
        titre: 'Présentation du Projet / Programme, Bailleurs & Cadre Institutionnel',
        commentaire: `${db.organisation.nom} (${db.organisation.sigle || '—'}) — Exercice clos le 31/12/${db.organisation.exercice_courant}. ${db.programmes.length} programme(s) et ${db.projets.length} projet(s).`,
        hasData: true,
        colonnes: ['Code', 'Projet', 'Responsable', 'Zone', 'Budget total'],
        lignes: db.projets.map((p) => [p.code, p.nom, p.responsable, p.zone_intervention, fmt(p.budget_total)]),
      },
      {
        numero: 2,
        code: 'Note 2',
        titre: 'Principes, Règles & Méthodes Comptables du Projet',
        commentaire: `Référentiel SYCEBNL (${db.organisation.regime_sycebnl.toUpperCase()}). Comptabilité d’engagement, coût historique, amortissement linéaire, rattachement des tirages bailleurs à l’exercice.`,
        hasData: true,
      },
      {
        numero: 3,
        code: 'Note 3',
        titre: 'Immobilisations Acquises sur Financement du Projet (Brut, Amort., VNC)',
        commentaire: `Brut : ${fmt(totalImmoBrut)} · Amortissements cumulés : ${fmt(totalImmoAmort)} · VNC : ${fmt(totalImmoNet)}.`,
        hasData: db.investissements.length > 0 || totalImmoBrut > 0,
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
        commentaire: `Valorisation totale des stocks : ${fmt(totalStocks)} (${db.stocks.length} article(s)).`,
        hasData: db.stocks.length > 0 || totalStocks > 0,
        colonnes: ['Code', 'Article', 'Magasin', 'Quantité', 'Valorisation'],
        lignes: db.stocks.map((s) => [s.code, s.designation, s.magasin, `${s.quantite_stock} ${s.unite}`, fmt(s.quantite_stock * s.cout_unitaire)]),
      },
      {
        numero: 5,
        code: 'Note 5',
        titre: 'Avances, Créances Bailleurs & Comptes de Tiers',
        commentaire: `Subventions à recevoir : ${fmt(Math.max(0, totalSubvAcc - totalSubvRecu))} · Autres créances : ${fmt(totalCreances)}.`,
        hasData: Math.max(0, totalSubvAcc - totalSubvRecu) > 0 || totalCreances > 0,
      },
      {
        numero: 6,
        code: 'Note 6',
        titre: 'Trésorerie du Projet (Comptes Désignés, Sous-Comptes & Caisses)',
        commentaire: `Disponibilités consolidées à la clôture : ${fmt(totalTreso)}.`,
        hasData: db.comptes_tresorerie.length > 0 || totalTreso > 0,
        colonnes: ['Code', 'Intitulé compte', 'Type', 'Ouverture', 'Clôture'],
        lignes: db.comptes_tresorerie.map((c) => [c.code, c.intitule, c.type_compte, fmt(c.solde_initial), fmt(c.solde_actuel)]),
      },
      {
        numero: 7,
        code: 'Note 7',
        titre: 'Fonds Affectés aux Investissements & Financements Bailleurs Reçus',
        commentaire: `Total conventions accordées : ${fmt(totalSubvAcc)} · Montant encaissé : ${fmt(totalSubvRecu)}.`,
        hasData: totalSubvAcc > 0 || totalSubvRecu > 0,
      },
      {
        numero: 8,
        code: 'Note 8',
        titre: 'Fonds Affectés & Reportés non encore consommés',
        commentaire: `Fonds dédiés / affectés (comptes 167/19) : ${fmt(c167_19)}.`,
        hasData: c167_19 > 0,
      },
      {
        numero: 9,
        code: 'Note 9',
        titre: 'Dettes Fournisseurs, Retenues de Garantie & Passif Circulant',
        commentaire: `Dettes fournisseurs et tiers restant à régler : ${fmt(totalDettes)}.`,
        hasData: dettesRows.length > 0 || totalDettes > 0,
        colonnes: ['Tiers', 'Objet', 'Échéance', 'Total', 'Reste à payer'],
        lignes: dettesRows.map((d) => [d.tiers, d.objet, d.date_echeance, fmt(d.montant_total), fmt(Math.max(0, d.montant_total - d.montant_regle))]),
      },
      {
        numero: 10,
        code: 'Note 10',
        titre: 'Emplois & Dépenses par Composante et Activité du Projet',
        commentaire: `${db.activites.length} activité(s) · Budget total alloué aux activités : ${fmt(budActivites)}.`,
        hasData: db.activites.length > 0 || budActivites > 0,
      },
      {
        numero: 11,
        code: 'Note 11',
        titre: 'Subventions & Tirages / Décaissements Bailleurs de l’Exercice',
        commentaire: `Détail des conventions et encaissements bailleurs.`,
        hasData: normal.notesAnnexes.subventions.length > 0,
        colonnes: ['Convention', 'Intitulé', 'Accordé', 'Encaissé', 'Reste'],
        lignes: normal.notesAnnexes.subventions.map((s) => [s.ref, s.intitule, fmt(s.accorde), fmt(s.recu), fmt(s.reste)]),
      },
      {
        numero: 12,
        code: 'Note 12',
        titre: 'Contributions des Bénéficiaires & Cofinancements Locaux',
        commentaire: `Dons, apports et cofinancements locaux mobilisés : ${fmt(totalDons)}.`,
        hasData: totalDons > 0,
      },
      {
        numero: 13,
        code: 'Note 13',
        titre: 'Achats de Biens, Kits & Appuis Directs aux Bénéficiaires (Cpte 60/65)',
        commentaire: `Achats & fournitures : ${fmt(c60)} · Appuis directs : ${fmt(c65)}.`,
        hasData: c60 > 0 || c65 > 0,
      },
      {
        numero: 14,
        code: 'Note 14',
        titre: 'Services Extérieurs, Missions, Ateliers & Formations (Cpte 61-63)',
        commentaire: `Services extérieurs et frais de terrain : ${fmt(c61_63)}.`,
        hasData: c61_63 > 0,
      },
      {
        numero: 15,
        code: 'Note 15',
        titre: 'Charges de Personnel affecté au Projet & Consultants (Cpte 66)',
        commentaire: `Effectif actif : ${db.personnel.length} · Masse salariale mensuelle : ${fmt(masseSal)} · Charges 66 : ${fmt(c66)}.`,
        hasData: db.personnel.length > 0 || c66 > 0,
      },
      {
        numero: 16,
        code: 'Note 16',
        titre: 'Dotations aux Amortissements & Dépréciations du Projet (Cpte 68)',
        commentaire: `Dotations comptabilisées de l’exercice : ${fmt(c68)}.`,
        hasData: c68 > 0,
      },
      {
        numero: 17,
        code: 'Note 17',
        titre: 'Tableau Emplois / Ressources du Projet',
        commentaire: `Total Ressources : ${fmt(normal.compteResultat.totalRessources)} · Total Emplois : ${fmt(normal.compteResultat.totalEmplois)} · Solde : ${fmt(normal.compteResultat.excedentOuDeficit)}.`,
        hasData: normal.compteResultat.totalRessources > 0 || normal.compteResultat.totalEmplois > 0,
      },
      {
        numero: 18,
        code: 'Note 18',
        titre: 'Tableau de Réconciliation des Comptes Désignés / Spéciaux',
        commentaire: `Ouverture : ${fmt(normal.fluxTresorerie.tresorerieOuverture)} · Variation nette : ${fmt(normal.fluxTresorerie.variationTresorerie)} · Clôture : ${fmt(normal.fluxTresorerie.tresorerieCloture)}.`,
        hasData: normal.fluxTresorerie.tresorerieOuverture > 0 || normal.fluxTresorerie.tresorerieCloture > 0,
      },
      {
        numero: 19,
        code: 'Note 19',
        titre: 'Tableau d’Exécution Budgétaire (Budget Prévu vs Réalisations)',
        commentaire: `Suivi comparatif d’exécution budgétaire par projet.`,
        hasData: normal.notesAnnexes.suiviBudgetaire.length > 0,
        colonnes: ['Projet', 'Prévu', 'Décaissé', 'Disponible', 'Taux'],
        lignes: normal.notesAnnexes.suiviBudgetaire.map((b) => [`${b.code} — ${b.projet}`, fmt(b.prevu), fmt(b.decaisse), fmt(b.disponible), `${b.taux}%`]),
      },
      {
        numero: 20,
        code: 'Note 20',
        titre: 'État des Demandes de Retrait de Fonds (DRF) & Décaissements',
        commentaire: `${db.demandes_fonds.length} demande(s) · Total décaissé : ${fmt(totalDrfDec)}.`,
        hasData: db.demandes_fonds.length > 0,
      },
      {
        numero: 21,
        code: 'Note 21',
        titre: 'État des Marchés, Appels d’Offres & Commandes Passées',
        commentaire: `${db.marches_commandes.length} marché(s) et commande(s) enregistré(s).`,
        hasData: db.marches_commandes.length > 0,
        colonnes: ['Réf.', 'Procédure', 'Objet', 'Attributaire', 'Montant'],
        lignes: db.marches_commandes.map((m) => [m.reference, m.type_procedure, m.objet, m.attributaire || '—', fmt(m.montant_attribue || m.budget_estime)]),
      },
      {
        numero: 22,
        code: 'Note 22',
        titre: 'Contributions Volontaires en Nature & Apports Non Monétaires',
        commentaire: `Dons en nature et bénévolat valorisés : ${fmt(totalDonsNature)}.`,
        hasData: totalDonsNature > 0,
      },
      {
        numero: 23,
        code: 'Note 23',
        titre: 'Engagements Hors Bilan & Événements Postérieurs à la Clôture',
        commentaire: `Aucun litige majeur ni événement postérieur à la clôture du 31/12/${db.organisation.exercice_courant}.`,
        hasData: false,
      },
      {
        numero: 24,
        code: 'Note 24',
        titre: 'Synthèse Physique, Indicateurs S&E & Bénéficiaires Atteints',
        commentaire: `${db.beneficiaires.length} bénéficiaire(s) · ${db.indicateurs_se.length} indicateur(s) S&E suivi(s).`,
        hasData: db.beneficiaires.length > 0 || db.indicateurs_se.length > 0,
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

  // NOTES 1 À 35 — ASSOCIATIONS, ONG, FONDATIONS & ORDRES PROFESSIONNELS (SYCEBNL OFFICIEL)
  const c26_27 = sumCompte(['26', '27'], 'D-C')
  const c48 = sumCompte(['48'], 'D-C')
  const c42_47_D = sumCompte(['42', '43', '44', '45', '46', '47'], 'D-C')
  const c50 = sumCompte(['50'], 'D-C')
  const c51 = sumCompte(['51'], 'D-C')
  const c10 = sumCompte(['10'], 'C-D')
  const c11_12 = sumCompte(['11', '12'], 'C-D')
  const c14_15 = sumCompte(['14', '15'], 'C-D')
  const c167_19 = sumCompte(['167', '19'], 'C-D')
  const c16 = sumCompte(['16'], 'C-D')
  const c40 = sumCompte(['40'], 'C-D')
  const c42_44 = sumCompte(['42', '43', '44'], 'C-D')
  const c46_47_C = sumCompte(['46', '47'], 'C-D')
  const c56 = sumCompte(['56'], 'C-D')
  const c60 = sumCompte(['60'], 'D-C')
  const c61 = sumCompte(['61'], 'D-C')
  const c62_63 = sumCompte(['62', '63'], 'D-C')
  const c64 = sumCompte(['64'], 'D-C')
  const c65 = sumCompte(['65'], 'D-C')
  const c66 = sumCompte(['66'], 'D-C')
  const c67 = sumCompte(['67'], 'D-C')
  const c77 = sumCompte(['77'], 'C-D')
  const c68 = sumCompte(['68'], 'D-C')
  const c79 = sumCompte(['79'], 'C-D')
  const cHAO_C = sumCompte(['82', '84', '86', '88'], 'C-D')
  const cHAO_D = sumCompte(['81', '83', '85', '87'], 'D-C')

  return [
    {
      numero: 1,
      code: 'Note 1',
      titre: 'Dettes Garanties par des Sûretés Réelles, Engagements Financiers & Contributions Volontaires en Nature',
      commentaire: `Sûretés réelles consenties : 0 ${db.organisation.devise} · Contributions volontaires en nature valorisées : ${fmt(totalDonsNature)}.`,
      hasData: totalDonsNature > 0,
    },
    {
      numero: 2,
      code: 'Note 2',
      titre: 'Informations Obligatoires',
      commentaire: `${db.organisation.nom} (${db.organisation.sigle || '—'}) · Forme : ${db.organisation.type_structure.toUpperCase()} · N° Récépissé/NIF : ${db.organisation.numero_recepisse || '—'} · Exercice clos le 31/12/${db.organisation.exercice_courant} (12 mois) · Régime SYCEBNL ${db.organisation.regime_sycebnl.toUpperCase()}.`,
      hasData: true,
    },
    {
      numero: 3,
      code: 'Note 3',
      titre: 'Événements Postérieurs à la Clôture de l’Exercice',
      commentaire: `Aucun événement postérieur à la clôture du 31/12/${db.organisation.exercice_courant} susceptible d’affecter la continuité d’exploitation.`,
      hasData: false,
    },
    {
      numero: 4,
      code: 'Note 4',
      titre: 'Changements de Méthodes Comptables, d’Estimations & Corrections d’Erreurs',
      commentaire: `Permanence des méthodes comptables appliquée sur l’exercice ${db.organisation.exercice_courant}. Aucun changement de méthode.`,
      hasData: false,
    },
    {
      numero: 5,
      code: 'Note 5A–5H',
      titre: 'Immobilisations (Incorporelles, Corporelles, Location-Acquisition, Dons/Legs, Amortissements, Dépréciations, Cessions, Réévaluations)',
      commentaire: `Brut : ${fmt(totalImmoBrut)} · Amortissements cumulés : ${fmt(totalImmoAmort)} · Valeur Nette Comptable : ${fmt(totalImmoNet)}.`,
      hasData: db.investissements.length > 0 || totalImmoBrut > 0,
      colonnes: ['Code', 'Désignation', 'Catégorie', 'Brut', 'Amort. cumulé', 'VNC'],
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
      numero: 6,
      code: 'Note 6',
      titre: 'Immobilisations Financières',
      commentaire: `Titres de participation, dépôts et cautionnements versés (Comptes 26/27) : ${fmt(c26_27)}.`,
      hasData: c26_27 > 0,
    },
    {
      numero: 7,
      code: 'Note 7',
      titre: 'Actif Circulant et Dettes Circulantes HAO',
      commentaire: `Créances et dettes Hors Activités Ordinaires (comptes 48) : ${fmt(c48)}.`,
      hasData: c48 > 0,
    },
    {
      numero: 8,
      code: 'Note 8',
      titre: 'Stocks et Encours',
      commentaire: `Valorisation totale des stocks (kits, intrants, fournitures) : ${fmt(totalStocks)} (${db.stocks.length} référence(s)).`,
      hasData: db.stocks.length > 0 || totalStocks > 0,
      colonnes: ['Code', 'Désignation', 'Magasin', 'Quantité', 'Valorisation'],
      lignes: db.stocks.map((s) => [s.code, s.designation, s.magasin, `${s.quantite_stock} ${s.unite}`, fmt(s.quantite_stock * s.cout_unitaire)]),
    },
    {
      numero: 9,
      code: 'Note 9',
      titre: 'Adhérents, Clients-Usagers',
      commentaire: `${db.adherents.length} adhérent(s) · Cotisations dues : ${fmt(cotDues)} · Encaissées : ${fmt(cotPayees)} · Reste à recouvrer : ${fmt(Math.max(0, cotDues - cotPayees))}.`,
      hasData: db.adherents.length > 0 || cotDues > 0,
    },
    {
      numero: 10,
      code: 'Note 10',
      titre: 'Autres Créances',
      commentaire: `Subventions à recevoir : ${fmt(Math.max(0, totalSubvAcc - totalSubvRecu))} · Autres créances tiers : ${fmt(totalCreances)} · Régul. Actif : ${fmt(c42_47_D)}.`,
      hasData: Math.max(0, totalSubvAcc - totalSubvRecu) > 0 || totalCreances > 0 || c42_47_D > 0,
    },
    {
      numero: 11,
      code: 'Note 11',
      titre: 'Titres de Placement',
      commentaire: `Titres de placement (Compte 50) : ${fmt(c50)}.`,
      hasData: c50 > 0,
    },
    {
      numero: 12,
      code: 'Note 12',
      titre: 'Valeurs à Encaisser',
      commentaire: `Chèques et effets à encaisser (Compte 51) : ${fmt(c51)}.`,
      hasData: c51 > 0,
    },
    {
      numero: 13,
      code: 'Note 13',
      titre: 'Disponibilités',
      commentaire: `Total des disponibilités en banques, caisses et mobile money : ${fmt(totalTreso)}.`,
      hasData: db.comptes_tresorerie.length > 0 || totalTreso > 0,
      colonnes: ['Code', 'Intitulé compte', 'Type', 'Solde ouverture', 'Solde clôture'],
      lignes: db.comptes_tresorerie.map((c) => [c.code, c.intitule, c.type_compte, fmt(c.solde_initial), fmt(c.solde_actuel)]),
    },
    {
      numero: 14,
      code: 'Note 14',
      titre: 'Écarts de Conversion',
      commentaire: `Écarts de conversion Actif / Passif (Comptes 478/479) : 0 ${db.organisation.devise}.`,
      hasData: false,
    },
    {
      numero: 15,
      code: 'Note 15',
      titre: 'Dotation',
      commentaire: `Fonds associatifs et dotations sans droit de reprise (Compte 10) : ${fmt(c10)}.`,
      hasData: c10 > 0,
    },
    {
      numero: 16,
      code: 'Note 16',
      titre: 'Réserves',
      commentaire: `Réserves et report à nouveau (Comptes 11/12) : ${fmt(c11_12)}.`,
      hasData: c11_12 > 0,
    },
    {
      numero: 17,
      code: 'Note 17A',
      titre: 'Subventions et Provisions Réglementées',
      commentaire: `Subventions d’investissement et provisions réglementées (Comptes 14/15) : ${fmt(c14_15)}.`,
      hasData: c14_15 > 0,
    },
    {
      numero: 18,
      code: 'Note 17B',
      titre: 'Fonds Affectés et Reportés',
      commentaire: `Fonds dédiés et subventions affectées non consommées (Comptes 167/19) : ${fmt(c167_19)}.`,
      hasData: c167_19 > 0,
    },
    {
      numero: 19,
      code: 'Note 18A',
      titre: 'Dettes Financières et Ressources Assimilées',
      commentaire: `Emprunts et dettes financières diverses (Compte 16) : ${fmt(c16)}.`,
      hasData: c16 > 0,
    },
    {
      numero: 20,
      code: 'Note 18B',
      titre: 'Actifs et Passifs Éventuels',
      commentaire: `Aucun actif ou passif éventuel significatif identifié à la clôture de l’exercice.`,
      hasData: false,
    },
    {
      numero: 21,
      code: 'Note 19',
      titre: 'Fournisseurs d’Exploitation',
      commentaire: `Dettes fournisseurs (Compte 40) : ${fmt(c40)} · Dettes tiers suivies : ${fmt(totalDettes)}.`,
      hasData: c40 > 0 || totalDettes > 0,
    },
    {
      numero: 22,
      code: 'Note 20',
      titre: 'Dettes Fiscales et Sociales',
      commentaire: `Dettes sociales (Cpte 42/43) et fiscales (Cpte 44) : ${fmt(c42_44)}.`,
      hasData: c42_44 > 0,
    },
    {
      numero: 23,
      code: 'Note 21',
      titre: 'Autres Dettes et Provisions pour Risques et Charges à Court Terme',
      commentaire: `Autres dettes et comptes de régularisation Passif (Comptes 46/47) : ${fmt(c46_47_C)}.`,
      hasData: c46_47_C > 0,
    },
    {
      numero: 24,
      code: 'Note 22',
      titre: 'Banques, Crédit d’Escompte et de Trésorerie',
      commentaire: `Découverts et crédits de trésorerie (Compte 56) : ${fmt(c56)}.`,
      hasData: c56 > 0,
    },
    {
      numero: 25,
      code: 'Note 23',
      titre: 'Revenus et Autres Produits',
      commentaire: `Total des ressources de l’exercice : ${fmt(normal.compteResultat.totalRessources)} (Cotisations, Subventions d’exploitation, Dons & Legs : ${fmt(totalDons)}).`,
      hasData: normal.compteResultat.totalRessources > 0 || db.dotations_dons.length > 0,
      colonnes: ['Reçu N°', 'Type apport', 'Donateur', 'Affectation', 'Valeur'],
      lignes: db.dotations_dons.map((d) => [d.recu_fiscal_numero, d.type_apport, d.donateur, d.affectation, fmt(d.valeur_estimee)]),
    },
    {
      numero: 26,
      code: 'Note 24',
      titre: 'Achats',
      commentaire: `Achats de fournitures, kits et consommables (Compte 60) : ${fmt(c60)}.`,
      hasData: c60 > 0,
    },
    {
      numero: 27,
      code: 'Note 25',
      titre: 'Transports',
      commentaire: `Frais de transport et déplacements de mission (Compte 61) : ${fmt(c61)}.`,
      hasData: c61 > 0,
    },
    {
      numero: 28,
      code: 'Note 26',
      titre: 'Services Extérieurs',
      commentaire: `Loyers, honoraires, ateliers, formations et prestations (Comptes 62/63) : ${fmt(c62_63)}.`,
      hasData: c62_63 > 0,
    },
    {
      numero: 29,
      code: 'Note 27',
      titre: 'Impôts et Taxes',
      commentaire: `Impôts, taxes et versements assimilés (Compte 64) : ${fmt(c64)}.`,
      hasData: c64 > 0,
    },
    {
      numero: 30,
      code: 'Note 28',
      titre: 'Autres Charges',
      commentaire: `Aides, bourses, secours aux bénéficiaires et autres charges (Compte 65) : ${fmt(c65)}.`,
      hasData: c65 > 0,
    },
    {
      numero: 31,
      code: 'Note 29',
      titre: 'Charges de Personnel',
      commentaire: `Effectif actif : ${db.personnel.filter((p) => p.statut === 'actif').length} · Masse salariale mensuelle : ${fmt(masseSal)} · Charges 66 : ${fmt(c66)}.`,
      hasData: db.personnel.length > 0 || c66 > 0,
    },
    {
      numero: 32,
      code: 'Note 30',
      titre: 'Frais Financiers et Charges Assimilées',
      commentaire: `Charges financières (Compte 67) : ${fmt(c67)} · Produits financiers (Compte 77) : ${fmt(c77)}.`,
      hasData: c67 > 0 || c77 > 0,
    },
    {
      numero: 33,
      code: 'Note 31',
      titre: 'Dotations aux Amortissements et aux Dépréciations',
      commentaire: `Dotations de l’exercice (Compte 68) : ${fmt(c68)}.`,
      hasData: c68 > 0,
    },
    {
      numero: 34,
      code: 'Note 32–34',
      titre: 'Reprises, Charges & Produits HAO et Contributions Volontaires en Nature',
      commentaire: `Reprises (79) : ${fmt(c79)} · Produits/Charges HAO (81-88) : ${fmt(cHAO_C)} / ${fmt(cHAO_D)}.`,
      hasData: c79 > 0 || cHAO_C > 0 || cHAO_D > 0,
    },
    {
      numero: 35,
      code: 'Note 35',
      titre: 'Tableau d’Exécution Budgétaire & Conventions Bailleurs',
      commentaire: `${db.projets.length} projet(s) · ${db.subventions.length} convention(s) bailleurs (${fmt(totalSubvAcc)} accordés / ${fmt(totalSubvRecu)} encaissés).`,
      hasData: normal.notesAnnexes.suiviBudgetaire.length > 0 || db.subventions.length > 0,
      colonnes: ['Projet', 'Budget prévu', 'Décaissé', 'Disponible', 'Taux'],
      lignes: normal.notesAnnexes.suiviBudgetaire.map((b) => [`${b.code} — ${b.projet}`, fmt(b.prevu), fmt(b.decaisse), fmt(b.disponible), `${b.taux}%`]),
    },
  ]
}
