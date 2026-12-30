import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { DAssongDatabase } from './types'
import { formatMontantEspace } from './format'

export function exporterRapportActivitesEtFinancierPDF(db: DAssongDatabase) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  doc.setFontSize(16)
  doc.text(`RAPPORT D'ACTIVITÉS & FINANCIER — ${db.organisation.sigle || db.organisation.nom}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`${db.organisation.nom} | Régime SYCEBNL : ${db.organisation.regime_sycebnl.toUpperCase()} | Exercice ${db.organisation.exercice_courant}`, 14, 25)

  const totalSubAcc = db.subventions.reduce((s, x) => s + x.montant_accorde, 0)
  const totalSubRec = db.subventions.reduce((s, x) => s + x.montant_recu, 0)
  const totalBudPrev = db.lignes_budgetaires.reduce((s, x) => s + x.montant_prevu, 0)
  const totalBudDec = db.lignes_budgetaires.reduce((s, x) => s + x.montant_decaisse, 0)
  const totalTreso = db.comptes_tresorerie.reduce((s, x) => s + x.solde_actuel, 0)
  const totalBens = db.beneficiaires.length
  const nbFemmes = db.beneficiaires.filter((b) => b.genre === 'F').length
  const nbJeunes = db.beneficiaires.filter((b) => b.age != null && b.age <= 35).length
  const pctFemmes = totalBens > 0 ? Math.round((nbFemmes / totalBens) * 100) : 0
  const pctJeunes = totalBens > 0 ? Math.round((nbJeunes / totalBens) * 100) : 0

  autoTable(doc, {
    startY: 32,
    head: [['Indicateur Clé', 'Valeur']],
    body: [
      ['Projets actifs / total', `${db.projets.filter((p) => p.statut === 'en_cours').length} / ${db.projets.length}`],
      ['Subventions accordées / encaissées', `${fmt(totalSubAcc)} / ${fmt(totalSubRec)}`],
      ['Exécution budgétaire (Décaissé / Prévu)', `${fmt(totalBudDec)} / ${fmt(totalBudPrev)} (${totalBudPrev ? Math.round((totalBudDec / totalBudPrev) * 100) : 0}%)`],
      ['Solde global de trésorerie', fmt(totalTreso)],
      ['Activités réalisées / prévues', `${db.activites.filter((a) => a.statut === 'realisee').length} / ${db.activites.length}`],
      ['Bénéficiaires enregistrés', `${totalBens} (${nbFemmes} Femmes — ${pctFemmes}%)`],
      ['Part des bénéficiaires jeunes (≤ 35 ans)', `${nbJeunes} / ${totalBens} (${pctJeunes}%)`],
    ],
  })

  const y1 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: y1,
    head: [['Code', 'Activité', 'Type', 'Participants (Prévus/Réels)', 'Coût réel', 'Statut']],
    body: db.activites.map((a) => [
      a.code,
      a.titre,
      a.type_activite,
      `${a.nb_participants_prevus} / ${a.nb_participants_reels}`,
      fmt(a.cout_reel),
      a.statut,
    ]),
  })

  const y2 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: y2,
    head: [['Convention', 'Subvention', 'Accordé', 'Reçu', 'Statut']],
    body: db.subventions.map((s) => [
      s.reference_convention,
      s.intitule,
      fmt(s.montant_accorde),
      fmt(s.montant_recu),
      s.statut,
    ]),
  })

  doc.save(`rapport-activites-financier-${db.organisation.sigle || 'd-assong'}.pdf`)
}

export function exporterRapportTresoreriePDF(db: DAssongDatabase) {
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  doc.setFontSize(15)
  doc.text(`RAPPORT DE TRÉSORERIE — ${db.organisation.nom}`, 14, 18)
  doc.setFontSize(10)
  doc.text(`Édité le ${new Date().toLocaleDateString('fr-FR')} via D-ASSONG (Suite DembaSolution)`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['Code', 'Compte', 'Type', 'Solde Initial', 'Solde Actuel']],
    body: db.comptes_tresorerie.map((c) => [c.code, c.intitule, c.type_compte, fmt(c.solde_initial), fmt(c.solde_actuel)]),
  })

  const y1 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: y1,
    head: [['Date', 'Type', 'Catégorie', 'Libellé', 'Mode', 'Montant']],
    body: db.mouvements_tresorerie.map((m) => [
      m.date_operation,
      m.type_mouvement === 'encaissement' ? 'Encaissement (+)' : 'Décaissement (-)',
      m.categorie,
      m.libelle,
      m.mode_paiement,
      fmt(m.montant),
    ]),
  })

  doc.save(`rapport-tresorerie-${Date.now()}.pdf`)
}

