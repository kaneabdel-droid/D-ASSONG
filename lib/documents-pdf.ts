import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatMontantEspace, formatNombreEspace } from './format'
import { REGLES_PAIE_ONG } from './rh-sycebnl'
import type {
  Adherent,
  AppelOffreMarche,
  ArticleStock,
  BulletinPaie,
  Cotisation,
  DAssongDatabase,
  PersonnelMembre,
  PointageRH,
  TrancheAge,
} from './types'

export function calculerTrancheAge(age: number | undefined, tranches: TrancheAge[]): string {
  if (age === undefined || age === null || Number.isNaN(age)) return 'Non renseigné'
  const match = tranches.find((t) => age >= t.min && (t.max === null || age <= t.max))
  return match ? match.label : 'Hors tranches'
}

export function imprimerBulletinPaiePDF(db: DAssongDatabase, bulletin: BulletinPaie, membre: PersonnelMembre) {
  const regle = REGLES_PAIE_ONG[bulletin.referentiel]
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, regle.devise)

  doc.setFontSize(15)
  doc.text(`BULLETIN DE PAIE — ${db.organisation.nom}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`Période : ${bulletin.periode} | Référentiel : ${regle.nom} | Édité le ${bulletin.date_edition}`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['Salarié / Collaborateur', 'Informations']],
    body: [
      ['Matricule & Nom', `${membre.matricule} — ${membre.nom_complet}`],
      ['Poste & Département', `${membre.poste} (${membre.departement})`],
      ['Contrat', membre.type_contrat],
      ['Organisme social', regle.organismeSocial],
    ],
  })

  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: y,
    head: [['Rubrique', 'Gains', 'Retenues']],
    body: [
      ['Salaire de base / Indemnité', fmt(bulletin.salaire_brut), ''],
      ['Primes & Indemnités', fmt(bulletin.primes), ''],
      [`Cotisations sociales salarié (${regle.tauxSalariePct}%)`, '', fmt(bulletin.cotisation_salariale)],
      [`Impôt sur revenu (${regle.tauxImpotMoyenPct}%)`, '', fmt(bulletin.impot_revenu)],
      ['Charges patronales (pour info)', fmt(bulletin.cotisation_patronale), ''],
      ['NET À PAYER', fmt(bulletin.net_a_payer), ''],
    ],
  })

  doc.save(`bulletin-paie-${membre.matricule}-${bulletin.periode}.pdf`)
}

export function imprimerFeuillePointagePDF(db: DAssongDatabase, pointages: PointageRH[]) {
  const doc = new jsPDF()
  doc.setFontSize(15)
  doc.text(`FEUILLE DE POINTAGE & TEMPS DE TRAVAIL — ${db.organisation.nom}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`Édité le ${new Date().toLocaleDateString('fr-FR')} via D-ASSONG`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['Date', 'Collaborateur', 'Projet', 'Tâche réalisée', 'Heures', 'Statut']],
    body: pointages.map((p) => {
      const m = db.personnel.find((x) => x.id === p.personnel_id)
      const pr = db.projets.find((x) => x.id === p.projet_id)
      return [p.date_pointage, m?.nom_complet || '—', pr?.code || 'Siège', p.tache, `${p.heures_travaillees} h`, p.statut]
    }),
  })
  doc.save(`feuille-pointage-${Date.now()}.pdf`)
}

export function imprimerBonCommandeOuMarchePDF(db: DAssongDatabase, m: AppelOffreMarche) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const titre = m.type_procedure === 'bon_commande' ? 'BON DE COMMANDE' : 'DOSSIER D’APPEL D’OFFRES / MARCHÉ'

  doc.setFontSize(15)
  doc.text(`${titre} — ${m.reference}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`${db.organisation.nom} | ${db.organisation.adresse}`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['Champ', 'Détail']],
    body: [
      ['Référence', m.reference],
      ['Type de procédure', m.type_procedure.replace('_', ' ').toUpperCase()],
      ['Objet', m.objet],
      ['Date publication / clôture', `${m.date_publication} → ${m.date_cloture}`],
      ['Budget estimé', fmt(m.budget_estime)],
      ['Attributaire / Fournisseur', m.attributaire || 'En cours d’attribution'],
      ['Montant attribué / commandé', fmt(m.montant_attribue || m.budget_estime)],
      ['Statut actuel', m.statut.replace('_', ' ').toUpperCase()],
    ],
  })
  doc.save(`${m.reference}.pdf`)
}

export function imprimerBonLivraisonStockPDF(db: DAssongDatabase, articles: ArticleStock[]) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  doc.setFontSize(15)
  doc.text(`BON DE LIVRAISON / INVENTAIRE STOCKS — ${db.organisation.nom}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`Édité le ${new Date().toLocaleDateString('fr-FR')}`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['Code', 'Désignation', 'Magasin', 'Quantité', 'Coût unitaire', 'Valeur']],
    body: articles.map((a) => [
      a.code,
      a.designation,
      a.magasin,
      `${formatNombreEspace(a.quantite_stock)} ${a.unite}`,
      fmt(a.cout_unitaire),
      fmt(a.quantite_stock * a.cout_unitaire),
    ]),
  })
  doc.save(`bon-livraison-stocks-${Date.now()}.pdf`)
}

export function imprimerBudgetProjetPDF(db: DAssongDatabase) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  doc.setFontSize(15)
  doc.text(`BUDGET PRÉVISIONNEL & EXÉCUTION — ${db.organisation.nom}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`Exercice ${db.organisation.exercice_courant}`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['Code', 'Rubrique', 'Projet', 'Prévu', 'Décaissé', 'Disponible', 'Taux']],
    body: db.lignes_budgetaires.map((l) => {
      const pr = db.projets.find((p) => p.id === l.projet_id)?.code || '—'
      const taux = l.montant_prevu > 0 ? Math.round((l.montant_decaisse / l.montant_prevu) * 100) : 0
      return [l.code_ligne, l.rubrique, pr, fmt(l.montant_prevu), fmt(l.montant_decaisse), fmt(l.montant_prevu - l.montant_decaisse), `${taux}%`]
    }),
  })
  doc.save(`budget-execution-${db.organisation.exercice_courant}.pdf`)
}

export function imprimerRecuCotisationPDF(db: DAssongDatabase, cot: Cotisation, adh: Adherent) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  doc.setFontSize(15)
  doc.text(`REÇU DE COTISATION — ${cot.recu_numero}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`${db.organisation.nom} (${db.organisation.sigle})`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['Détail', 'Valeur']],
    body: [
      ['Adhérent', `${adh.numero_membre} — ${adh.nom_complet} (${adh.qualite})`],
      ['Année / Période', `${cot.annee} (${cot.periode})`],
      ['Montant dû', fmt(cot.montant_du)],
      ['Montant payé', fmt(cot.montant_paye)],
      ['Mode & Date de paiement', `${cot.mode_paiement} le ${cot.date_paiement}`],
      ['Statut', cot.statut.replace('_', ' ').toUpperCase()],
    ],
  })
  doc.save(`recu-cotisation-${cot.recu_numero}.pdf`)
}

export function imprimerRapportBeneficiairePDF(db: DAssongDatabase) {
  const doc = new jsPDF()
  doc.setFontSize(14)
  doc.text(`RAPPORT BÉNÉFICIAIRES PAR PROGRAMME, PROJET, GENRE & ÂGE`, 14, 18)
  doc.setFontSize(9.5)
  doc.text(`${db.organisation.nom} | Total bénéficiaires : ${db.beneficiaires.length} | Édité le ${new Date().toLocaleDateString('fr-FR')}`, 14, 24)

  // 1. Synthèse par Programme
  const parProgramme = db.programmes.map((prog) => {
    const projetsIds = db.projets.filter((p) => p.programme_id === prog.id).map((p) => p.id)
    const bens = db.beneficiaires.filter((b) => projetsIds.includes(b.projet_id))
    return [
      `${prog.code} — ${prog.nom}`,
      String(bens.length),
      String(bens.filter((b) => b.genre === 'F').length),
      String(bens.filter((b) => b.genre === 'M').length),
      String(bens.filter((b) => b.genre === 'Mixte').length),
    ]
  })
  autoTable(doc, {
    startY: 30,
    head: [['Programme', 'Total Bén.', 'Femmes/F', 'Hommes', 'Mixte']],
    body: parProgramme.length ? parProgramme : [['Aucun programme', String(db.beneficiaires.length), '-', '-', '-']],
  })

  // 2. Synthèse par Projet
  const yProg = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  const parProjet = db.projets.map((pr) => {
    const prog = db.programmes.find((pg) => pg.id === pr.programme_id)
    const bens = db.beneficiaires.filter((b) => b.projet_id === pr.id)
    return [
      `${pr.code} — ${pr.nom}`,
      prog?.code || '—',
      String(bens.length),
      String(bens.filter((b) => b.genre === 'F').length),
      String(bens.filter((b) => b.genre === 'M').length),
    ]
  })
  autoTable(doc, {
    startY: yProg,
    head: [['Projet', 'Programme', 'Total Bén.', 'Femmes/F', 'Hommes']],
    body: parProjet,
  })

  // 3. Synthèse par Tranche d'âge dynamique
  const yProj = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  const parTranche = new Map<string, number>()
  for (const b of db.beneficiaires) {
    const tr = calculerTrancheAge(b.age, db.tranches_age)
    parTranche.set(tr, (parTranche.get(tr) || 0) + 1)
  }
  autoTable(doc, {
    startY: yProj,
    head: [['Tranche d’âge', 'Effectif']],
    body: Array.from(parTranche.entries()).map(([k, v]) => [k, String(v)]),
  })

  // 4. Liste détaillée avec Programme & Projet
  const yTr = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  autoTable(doc, {
    startY: yTr,
    head: [['Code', 'Nom / Groupement', 'Programme', 'Projet', 'Genre', 'Âge', 'Tranche', 'Localité']],
    body: db.beneficiaires.map((b) => {
      const pr = db.projets.find((p) => p.id === b.projet_id)
      const pg = db.programmes.find((g) => g.id === pr?.programme_id)
      return [
        b.code,
        b.nom_complet,
        pg?.code || '—',
        pr?.code || '—',
        b.genre,
        b.age != null ? String(b.age) : '—',
        calculerTrancheAge(b.age, db.tranches_age),
        b.localite,
      ]
    }),
  })
  doc.save(`rapport-beneficiaires-projets-programmes-${Date.now()}.pdf`)
}

export function imprimerRapportBailleurPDF(db: DAssongDatabase) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  doc.setFontSize(15)
  doc.text(`RAPPORT BAILLEURS & SUBVENTIONS — ${db.organisation.nom}`, 14, 18)

  autoTable(doc, {
    startY: 28,
    head: [['Convention', 'Bailleur', 'Intitulé', 'Accordé', 'Encaissé', 'Reste à recevoir', 'Taux']],
    body: db.subventions.map((s) => {
      const b = db.partenaires.find((p) => p.id === s.bailleur_id)?.nom || '—'
      const taux = s.montant_accorde > 0 ? Math.round((s.montant_recu / s.montant_accorde) * 100) : 0
      return [s.reference_convention, b, s.intitule, fmt(s.montant_accorde), fmt(s.montant_recu), fmt(Math.max(0, s.montant_accorde - s.montant_recu)), `${taux}%`]
    }),
  })
  doc.save(`rapport-bailleurs-${Date.now()}.pdf`)
}

export function imprimerRapportSuiviEvalPDF(db: DAssongDatabase) {
  const doc = new jsPDF()
  doc.setFontSize(15)
  doc.text(`RAPPORT DE SUIVI-ÉVALUATION (S&E) — ${db.organisation.nom}`, 14, 18)

  autoTable(doc, {
    startY: 28,
    head: [['Code', 'Indicateur', 'Cible', 'Atteint', 'Taux', 'Source de vérification']],
    body: db.indicateurs_se.map((i) => {
      const taux = i.valeur_cible > 0 ? Math.round((i.valeur_atteinte / i.valeur_cible) * 100) : 0
      return [i.code, i.intitule, `${i.valeur_cible} ${i.unite}`, `${i.valeur_atteinte} ${i.unite}`, `${taux}%`, i.source_verification]
    }),
  })
  doc.save(`rapport-suivi-evaluation-${Date.now()}.pdf`)
}

