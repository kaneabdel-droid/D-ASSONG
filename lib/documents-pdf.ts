import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatMontantEspace, formatNombreEspace } from './format'
import { REGLES_PAIE_ONG } from './rh-sycebnl'
import { calculerDotationsEntiteEtBeneficiaires, construireRegistreQuiRecoitQuoi } from './reports-pdf'
import type { BalanceGenerale } from './sycebnl'
import type {
  Adherent,
  AppelOffreMarche,
  ArticleStock,
  AuditEntry,
  BulletinPaie,
  Cotisation,
  DAssongDatabase,
  EcritureComptable,
  LigneBilanOuverture,
  MouvementTresorerie,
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
  const totalBens = db.beneficiaires.length
  const nbJeunes = db.beneficiaires.filter((b) => b.age != null && b.age <= 35).length
  const pctJeunes = totalBens > 0 ? Math.round((nbJeunes / totalBens) * 100) : 0

  doc.setFontSize(14)
  doc.text(`RAPPORT BÉNÉFICIAIRES PAR PROGRAMME, PROJET, GENRE & ÂGE`, 14, 18)
  doc.setFontSize(9.5)
  doc.text(
    `${db.organisation.nom} | Total : ${totalBens} | Part des bénéficiaires jeunes (≤ 35 ans) : ${nbJeunes}/${totalBens} (${pctJeunes}%) | ${new Date().toLocaleDateString('fr-FR')}`,
    14,
    24
  )

  // 1. Synthèse par Programme
  const parProgramme = db.programmes.map((prog) => {
    const projetsIds = db.projets.filter((p) => p.programme_id === prog.id).map((p) => p.id)
    const bens = db.beneficiaires.filter((b) => projetsIds.includes(b.projet_id))
    const j = bens.filter((b) => b.age != null && b.age <= 35).length
    const pJ = bens.length > 0 ? Math.round((j / bens.length) * 100) : 0
    return [
      `${prog.code} — ${prog.nom}`,
      String(bens.length),
      String(bens.filter((b) => b.genre === 'F').length),
      String(bens.filter((b) => b.genre === 'M').length),
      `${j} (${pJ}%)`,
    ]
  })
  autoTable(doc, {
    startY: 30,
    head: [['Programme', 'Total Bén.', 'Femmes/F', 'Hommes', 'Part Jeunes (≤35)']],
    body: parProgramme.length ? parProgramme : [['Aucun programme', String(totalBens), '-', '-', `${nbJeunes} (${pctJeunes}%)`]],
  })

  // 2. Synthèse par Projet
  const yProg = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  const parProjet = db.projets.map((pr) => {
    const prog = db.programmes.find((pg) => pg.id === pr.programme_id)
    const bens = db.beneficiaires.filter((b) => b.projet_id === pr.id)
    const j = bens.filter((b) => b.age != null && b.age <= 35).length
    const pJ = bens.length > 0 ? Math.round((j / bens.length) * 100) : 0
    return [
      `${pr.code} — ${pr.nom}`,
      prog?.code || '—',
      String(bens.length),
      String(bens.filter((b) => b.genre === 'F').length),
      String(bens.filter((b) => b.genre === 'M').length),
      `${j} (${pJ}%)`,
    ]
  })
  autoTable(doc, {
    startY: yProg,
    head: [['Projet', 'Programme', 'Total Bén.', 'Femmes/F', 'Hommes', 'Part Jeunes (≤35)']],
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
    head: [['Tranche d’âge', 'Effectif', 'Part (%)']],
    body: [
      ...Array.from(parTranche.entries()).map(([k, v]) => [k, String(v), `${totalBens > 0 ? Math.round((v / totalBens) * 100) : 0}%`]),
      ['Part des bénéficiaires jeunes (≤ 35 ans)', String(nbJeunes), `${pctJeunes}%`],
    ],
  })

  // 4. Synthèse financière Entité & Bénéficiaires (Investissements, Fonds de roulement, Autres) avec %
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const glob = calculerDotationsEntiteEtBeneficiaires(db)
  const fmtPct = (v: number, tot: number) => `${fmt(v)} (${tot > 0 ? Math.round((v / tot) * 100) : 0}%)`
  const yFin = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  autoTable(doc, {
    startY: yFin,
    head: [['SYNTHÈSE GLOBALE (Entité & Bénéficiaires)', 'Investissements', 'Fonds de roulement', 'Autres', 'Total (% Global)']],
    styles: { fontSize: 7.5 },
    body: [
      ['Entité', fmtPct(glob.entiteInvestissements, glob.totalGlobal), fmtPct(glob.entiteFondsRoulement, glob.totalGlobal), fmtPct(glob.entiteAutres, glob.totalGlobal), fmtPct(glob.entiteTotal, glob.totalGlobal)],
      ['Bénéficiaires', fmtPct(glob.benefInvestissements, glob.totalGlobal), fmtPct(glob.benefFondsRoulement, glob.totalGlobal), fmtPct(glob.benefAutres, glob.totalGlobal), fmtPct(glob.benefTotal, glob.totalGlobal)],
      ['TOTAL GÉNÉRAL', fmtPct(glob.entiteInvestissements + glob.benefInvestissements, glob.totalGlobal), fmtPct(glob.entiteFondsRoulement + glob.benefFondsRoulement, glob.totalGlobal), fmtPct(glob.entiteAutres + glob.benefAutres, glob.totalGlobal), fmtPct(glob.totalGlobal, glob.totalGlobal)],
    ],
  })

  const yFinProg = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  autoTable(doc, {
    startY: yFinProg,
    head: [['PAR PROGRAMME (Entité & Bénéficiaires)', 'Ent. Inv.', 'Ent. FR', 'Ent. Autres', 'Bén. Inv.', 'Bén. FR', 'Bén. Autres']],
    styles: { fontSize: 7 },
    body: db.programmes.map((pg) => {
      const pids = db.projets.filter((p) => p.programme_id === pg.id).map((p) => p.id)
      const d = calculerDotationsEntiteEtBeneficiaires(db, pids)
      return [`${pg.code} — ${pg.nom}`, fmtPct(d.entiteInvestissements, d.totalGlobal), fmtPct(d.entiteFondsRoulement, d.totalGlobal), fmtPct(d.entiteAutres, d.totalGlobal), fmtPct(d.benefInvestissements, d.totalGlobal), fmtPct(d.benefFondsRoulement, d.totalGlobal), fmtPct(d.benefAutres, d.totalGlobal)]
    }),
  })

  const yFinProj = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  autoTable(doc, {
    startY: yFinProj,
    head: [['PAR PROJET (Entité & Bénéficiaires)', 'Ent. Inv.', 'Ent. FR', 'Ent. Autres', 'Bén. Inv.', 'Bén. FR', 'Bén. Autres']],
    styles: { fontSize: 7 },
    body: db.projets.map((pr) => {
      const d = calculerDotationsEntiteEtBeneficiaires(db, [pr.id])
      return [`${pr.code} — ${pr.nom}`, fmtPct(d.entiteInvestissements, d.totalGlobal), fmtPct(d.entiteFondsRoulement, d.totalGlobal), fmtPct(d.entiteAutres, d.totalGlobal), fmtPct(d.benefInvestissements, d.totalGlobal), fmtPct(d.benefFondsRoulement, d.totalGlobal), fmtPct(d.benefAutres, d.totalGlobal)]
    }),
  })

  // 5. Qui reçoit Quoi · Combien · Quand
  const registre = construireRegistreQuiRecoitQuoi(db)
  const yReg = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  autoTable(doc, {
    startY: yReg,
    head: [['QUI REÇOIT QUOI · COMBIEN · QUAND', 'Destinataire', 'Prog./Proj.', 'Catégorie', 'Libellé', 'Montant']],
    styles: { fontSize: 7 },
    body: registre.slice(0, 40).map((r) => [
      r.date,
      r.destinataire,
      `${r.programme} / ${r.projet}`,
      r.categorie,
      r.libelle,
      fmt(r.montant),
    ]),
  })

  // 6. Liste détaillée avec Programme & Projet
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

function enTeteListePDF(doc: jsPDF, titre: string, db: DAssongDatabase, sousTitre?: string) {
  doc.setFontSize(14)
  doc.text(`${titre} — ${db.organisation.nom}`, 14, 16)
  doc.setFontSize(9.5)
  doc.text(
    sousTitre || `Exercice ${db.organisation.exercice_courant} · Édité le ${new Date().toLocaleDateString('fr-FR')} via D-ASSONG`,
    14,
    22
  )
}

export function imprimerListePartenairesPDF(db: DAssongDatabase) {
  const doc = new jsPDF()
  enTeteListePDF(doc, 'LISTE DES PARTENAIRES & BAILLEURS', db)
  autoTable(doc, {
    startY: 28,
    head: [['Partenaire', 'Type', 'Pays', 'Email', 'Téléphone']],
    body: db.partenaires.map((p) => [p.nom, p.type_partenaire, p.pays, p.email || '—', p.telephone || '—']),
  })
  doc.save(`liste-partenaires-${Date.now()}.pdf`)
}

export function imprimerListeBeneficiairesPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  enTeteListePDF(doc, 'LISTE DES BÉNÉFICIAIRES', db, `Total : ${db.beneficiaires.length} bénéficiaire(s) · Édité le ${new Date().toLocaleDateString('fr-FR')}`)
  autoTable(doc, {
    startY: 28,
    head: [['Code', 'Nom complet', 'Type', 'Genre', 'Âge', 'Tranche d’âge', 'Téléphone', 'Localité', 'Projet']],
    body: db.beneficiaires.map((b) => {
      const pr = db.projets.find((x) => x.id === b.projet_id)
      return [
        b.code,
        b.nom_complet,
        b.type_beneficiaire,
        b.genre || '—',
        b.age != null ? String(b.age) : '—',
        calculerTrancheAge(b.age, db.tranches_age),
        b.telephone || '—',
        b.localite || '—',
        pr ? `${pr.code}` : '—',
      ]
    }),
  })
  doc.save(`liste-beneficiaires-${Date.now()}.pdf`)
}

export function imprimerListeActivitesPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  enTeteListePDF(doc, 'LISTE DES ACTIVITÉS', db)
  autoTable(doc, {
    startY: 28,
    head: [['Code', 'Type', 'Titre', 'Lieu', 'Date début', 'Formateur / Coach', 'Participants', 'Budget alloué', 'Statut']],
    body: db.activites.map((a) => [
      a.code,
      a.type_activite,
      a.titre,
      a.lieu,
      a.date_debut,
      a.formateur_coach,
      `${a.nb_participants_reels} / ${a.nb_participants_prevus}`,
      fmt(a.budget_alloue),
      a.statut,
    ]),
  })
  doc.save(`liste-activites-${Date.now()}.pdf`)
}

export function imprimerListePersonnelPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const masse = db.personnel.filter((p) => p.statut === 'actif').reduce((s, p) => s + p.salaire_brut, 0)
  enTeteListePDF(doc, 'LISTE DU PERSONNEL', db, `Effectif : ${db.personnel.length} · Masse salariale active : ${fmt(masse)}`)
  autoTable(doc, {
    startY: 28,
    head: [['Matricule', 'Nom complet', 'Poste', 'Département', 'Contrat', 'Embauche', 'Salaire brut', 'Téléphone', 'Statut']],
    body: db.personnel.map((p) => [
      p.matricule,
      p.nom_complet,
      p.poste,
      p.departement,
      p.type_contrat,
      p.date_embauche,
      fmt(p.salaire_brut),
      p.telephone || '—',
      p.statut,
    ]),
  })
  doc.save(`liste-personnel-${Date.now()}.pdf`)
}

export function imprimerListeStocksPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const val = db.stocks.reduce((s, x) => s + x.quantite_stock * x.cout_unitaire, 0)
  enTeteListePDF(doc, 'ÉTAT & LISTE DES STOCKS', db, `Articles : ${db.stocks.length} · Valorisation totale : ${fmt(val)}`)
  autoTable(doc, {
    startY: 28,
    head: [['Code', 'Désignation', 'Catégorie', 'Magasin', 'Stock', 'Seuil alerte', 'Coût unitaire', 'Valorisation', 'État']],
    body: db.stocks.map((s) => [
      s.code,
      s.designation,
      s.categorie,
      s.magasin,
      `${formatNombreEspace(s.quantite_stock)} ${s.unite}`,
      `${formatNombreEspace(s.seuil_alerte)} ${s.unite}`,
      fmt(s.cout_unitaire),
      fmt(s.quantite_stock * s.cout_unitaire),
      s.quantite_stock <= s.seuil_alerte ? 'ALERTE SEUIL' : 'Normal',
    ]),
  })
  doc.save(`liste-stocks-${Date.now()}.pdf`)
}

export function imprimerListeCommandesPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  enTeteListePDF(doc, 'LISTE DES COMMANDES, APPELS D’OFFRES & MARCHÉS', db)
  autoTable(doc, {
    startY: 28,
    head: [['Référence', 'Procédure', 'Objet', 'Attributaire', 'Clôture', 'Budget estimé', 'Montant attribué', 'Statut']],
    body: db.marches_commandes.map((m) => [
      m.reference,
      m.type_procedure.replace('_', ' '),
      m.objet,
      m.attributaire || '—',
      m.date_cloture,
      fmt(m.budget_estime),
      fmt(m.montant_attribue),
      m.statut,
    ]),
  })
  doc.save(`liste-commandes-marches-${Date.now()}.pdf`)
}

export function imprimerListeAdherentsPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  enTeteListePDF(doc, 'REGISTRE DES ADHÉRENTS', db, `Total : ${db.adherents.length} adhérent(s) · Édité le ${new Date().toLocaleDateString('fr-FR')}`)
  autoTable(doc, {
    startY: 28,
    head: [['N° Membre', 'Nom complet', 'Genre', 'Âge', 'Qualité', 'Téléphone', 'Email', 'Adhésion', 'Statut']],
    body: db.adherents.map((a) => [
      a.numero_membre,
      a.nom_complet,
      a.genre,
      a.age != null ? String(a.age) : '—',
      a.qualite,
      a.telephone || '—',
      a.email || '—',
      a.date_adhesion,
      a.statut,
    ]),
  })
  doc.save(`liste-adherents-${Date.now()}.pdf`)
}

export function imprimerListeInvestissementsPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const totalOrigine = db.investissements.reduce((s, i) => s + i.valeur_origine, 0)
  const totalVnc = db.investissements.reduce((s, i) => s + Math.max(0, i.valeur_origine - i.amortissement_cumule), 0)
  enTeteListePDF(doc, 'REGISTRE DES INVESTISSEMENTS & IMMOBILISATIONS', db, `Valeur d’origine : ${fmt(totalOrigine)} · VNC totale : ${fmt(totalVnc)}`)
  autoTable(doc, {
    startY: 28,
    head: [['Code Immo', 'Désignation', 'Catégorie', 'Acquisition', 'Durée', 'Valeur origine', 'Amort. cumulé', 'VNC', 'État']],
    body: db.investissements.map((i) => [
      i.code_immo,
      i.designation,
      i.categorie,
      i.date_acquisition,
      `${i.duree_amortissement_ans} ans`,
      fmt(i.valeur_origine),
      fmt(i.amortissement_cumule),
      fmt(Math.max(0, i.valeur_origine - i.amortissement_cumule)),
      i.etat,
    ]),
  })
  doc.save(`liste-investissements-${Date.now()}.pdf`)
}

export function imprimerListeSubventionsPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  enTeteListePDF(doc, 'LISTE DES SUBVENTIONS & CONVENTIONS BAILLEURS', db)
  autoTable(doc, {
    startY: 28,
    head: [['Convention', 'Intitulé', 'Bailleur', 'Projet', 'Accordé', 'Encaissé', 'Reste à recevoir', 'Statut']],
    body: db.subventions.map((s) => {
      const b = db.partenaires.find((p) => p.id === s.bailleur_id)?.nom || '—'
      const pr = db.projets.find((p) => p.id === s.projet_id)?.code || '—'
      return [
        s.reference_convention,
        s.intitule,
        b,
        pr,
        fmt(s.montant_accorde),
        fmt(s.montant_recu),
        fmt(Math.max(0, s.montant_accorde - s.montant_recu)),
        s.statut,
      ]
    }),
  })
  doc.save(`liste-subventions-${Date.now()}.pdf`)
}

export function imprimerJournalTresoreriePDF(
  db: DAssongDatabase,
  mouvements: MouvementTresorerie[] = db.mouvements_tresorerie,
  sousTitre?: string
) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const totalEnc = mouvements.filter((m) => m.type_mouvement === 'encaissement').reduce((s, m) => s + m.montant, 0)
  const totalDec = mouvements.filter((m) => m.type_mouvement === 'decaissement').reduce((s, m) => s + m.montant, 0)
  enTeteListePDF(
    doc,
    'JOURNAL DE TRÉSORERIE',
    db,
    sousTitre || `${mouvements.length} opération(s) · Encaissements : ${fmt(totalEnc)} · Décaissements : ${fmt(totalDec)}`
  )
  autoTable(doc, {
    startY: 28,
    head: [['Date', 'Réf.', 'Compte', 'Type', 'Catégorie', 'Libellé', 'Mode', 'Encaissement', 'Décaissement']],
    body: [
      ...mouvements.map((m) => {
        const cpt = db.comptes_tresorerie.find((c) => c.id === m.compte_id)?.intitule || '—'
        return [
          m.date_operation,
          m.reference_piece,
          cpt,
          m.type_mouvement,
          m.categorie,
          m.libelle,
          m.mode_paiement,
          m.type_mouvement === 'encaissement' ? fmt(m.montant) : '—',
          m.type_mouvement === 'decaissement' ? fmt(m.montant) : '—',
        ]
      }),
      ['TOTAUX', '', '', '', '', '', '', fmt(totalEnc), fmt(totalDec)],
    ],
  })
  doc.save(`journal-tresorerie-${Date.now()}.pdf`)
}

export function imprimerJournalComptablePDF(
  db: DAssongDatabase,
  ecritures: EcritureComptable[] = db.ecritures_comptables,
  sousTitre?: string
) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const totalDebit = ecritures.reduce((s, e) => s + e.debit, 0)
  const totalCredit = ecritures.reduce((s, e) => s + e.credit, 0)
  enTeteListePDF(
    doc,
    'JOURNAL COMPTABLE & ÉCRITURES SYCEBNL',
    db,
    sousTitre || `${ecritures.length} écriture(s) · Total Débit : ${fmt(totalDebit)} · Total Crédit : ${fmt(totalCredit)}`
  )
  autoTable(doc, {
    startY: 28,
    head: [['Date', 'Journal', 'Pièce', 'Compte', 'Libellé compte', 'Libellé écriture', 'Débit', 'Crédit']],
    body: [
      ...ecritures.map((e) => [
        e.date_ecriture,
        e.journal,
        e.numero_piece,
        e.compte_sycebnl,
        e.libelle_compte,
        e.libelle_ecriture,
        e.debit ? fmt(e.debit) : '—',
        e.credit ? fmt(e.credit) : '—',
      ]),
      ['TOTAUX', '', '', '', '', '', fmt(totalDebit), fmt(totalCredit)],
    ],
  })
  doc.save(`journal-comptable-${Date.now()}.pdf`)
}

export function imprimerListeCreancesDettesPDF(db: DAssongDatabase) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const totalCreances = db.creances_dettes.filter((x) => x.type_ecriture === 'creance').reduce((s, x) => s + (x.montant_total - x.montant_regle), 0)
  const totalDettes = db.creances_dettes.filter((x) => x.type_ecriture === 'dette').reduce((s, x) => s + (x.montant_total - x.montant_regle), 0)
  enTeteListePDF(
    doc,
    'ÉTAT DES CRÉANCES & DETTES',
    db,
    `Créances à recouvrer : ${fmt(totalCreances)} · Dettes à payer : ${fmt(totalDettes)}`
  )
  autoTable(doc, {
    startY: 28,
    head: [['Type', 'Tiers', 'Objet', 'Émission', 'Échéance', 'Montant total', 'Réglé', 'Reste', 'Statut']],
    body: db.creances_dettes.map((c) => [
      c.type_ecriture === 'creance' ? 'Créance' : 'Dette',
      c.tiers,
      c.objet,
      c.date_emission,
      c.date_echeance,
      fmt(c.montant_total),
      fmt(c.montant_regle),
      fmt(Math.max(0, c.montant_total - c.montant_regle)),
      c.statut,
    ]),
  })
  doc.save(`liste-creances-dettes-${Date.now()}.pdf`)
}

export function imprimerJournalAuditPDF(db: DAssongDatabase, entries: AuditEntry[] = db.journal_audit) {
  const doc = new jsPDF({ orientation: 'landscape' })
  enTeteListePDF(doc, 'JOURNAL D’AUDIT IMMUABLE', db, `${entries.length} entrée(s) · Édité le ${new Date().toLocaleDateString('fr-FR')}`)
  autoTable(doc, {
    startY: 28,
    head: [['Date / Heure', 'Acteur', 'Rôle', 'Action', 'Entité', 'Détails']],
    body: entries.map((a) => [a.created_at.slice(0, 16).replace('T', ' '), a.acteur_nom, a.role, a.action, a.entite, a.details]),
  })
  doc.save(`journal-audit-${Date.now()}.pdf`)
}

export function imprimerBilanOuverturePDF(db: DAssongDatabase, lignes: LigneBilanOuverture[]) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const actifs = lignes.filter((l) => l.cote === 'actif')
  const passifs = lignes.filter((l) => l.cote === 'passif')
  const totalActif = actifs.reduce((s, l) => s + l.montant_net, 0)
  const totalPassif = passifs.reduce((s, l) => s + l.montant_net, 0)
  enTeteListePDF(doc, `BILAN D’OUVERTURE — EXERCICE ${db.organisation.exercice_courant}`, db, `Total Actif : ${fmt(totalActif)} · Total Passif : ${fmt(totalPassif)}`)

  autoTable(doc, {
    startY: 28,
    head: [['Compte', 'ACTIF D’OUVERTURE', 'Brut', 'Amort./Prov.', 'Net']],
    body: [
      ...actifs.map((l) => [l.compte, l.libelle, fmt(l.montant_brut), fmt(l.amort_provision), fmt(l.montant_net)]),
      ['', 'TOTAL ACTIF D’OUVERTURE', '', '', fmt(totalActif)],
    ],
  })
  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: y,
    head: [['Compte', 'PASSIF D’OUVERTURE', 'Montant Net']],
    body: [
      ...passifs.map((l) => [l.compte, l.libelle, fmt(l.montant_net)]),
      ['', 'TOTAL PASSIF D’OUVERTURE', fmt(totalPassif)],
    ],
  })
  doc.save(`bilan-ouverture-${db.organisation.exercice_courant}-${Date.now()}.pdf`)
}

export function imprimerBalanceGeneralePDF(db: DAssongDatabase, balance: BalanceGenerale, sousTitre?: string) {
  const doc = new jsPDF({ orientation: 'landscape' })
  const fmt = (n: number) => (n ? formatMontantEspace(n, db.organisation.devise) : '—')
  enTeteListePDF(
    doc,
    `BALANCE GÉNÉRALE DES COMPTES (6 COLONNES) — EXERCICE ${db.organisation.exercice_courant}`,
    db,
    sousTitre || `${balance.lignes.length} compte(s) · ${balance.equilibree ? 'Balance équilibrée' : 'Écart détecté'}`
  )
  autoTable(doc, {
    startY: 28,
    head: [['Compte', 'Intitulé du compte', 'Ouv. Débit', 'Ouv. Crédit', 'Mvt Débit', 'Mvt Crédit', 'Clôt. Débit', 'Clôt. Crédit']],
    body: [
      ...balance.lignes.map((r) => [
        r.compte,
        r.libelle,
        fmt(r.ouvertureDebit),
        fmt(r.ouvertureCredit),
        fmt(r.mvtDebit),
        fmt(r.mvtCredit),
        fmt(r.clotureDebit),
        fmt(r.clotureCredit),
      ]),
      [
        'TOTAUX',
        '',
        formatMontantEspace(balance.totaux.ouvertureDebit, db.organisation.devise),
        formatMontantEspace(balance.totaux.ouvertureCredit, db.organisation.devise),
        formatMontantEspace(balance.totaux.mvtDebit, db.organisation.devise),
        formatMontantEspace(balance.totaux.mvtCredit, db.organisation.devise),
        formatMontantEspace(balance.totaux.clotureDebit, db.organisation.devise),
        formatMontantEspace(balance.totaux.clotureCredit, db.organisation.devise),
      ],
    ],
  })
  doc.save(`balance-generale-${db.organisation.exercice_courant}-${Date.now()}.pdf`)
}

