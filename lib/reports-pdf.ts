import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { DAssongDatabase } from './types'
import { formatMontantEspace } from './format'

export interface DotationEntiteBeneficiaire {
  entiteInvestissements: number
  entiteFondsRoulement: number
  entiteAutres: number
  entiteTotal: number
  benefInvestissements: number
  benefFondsRoulement: number
  benefAutres: number
  benefTotal: number
  totalGlobal: number
}

export function calculerDotationsEntiteEtBeneficiaires(
  db: DAssongDatabase,
  projetIds?: string[]
): DotationEntiteBeneficiaire {
  const matchProjet = (pid?: string) => !projetIds || (pid ? projetIds.includes(pid) : false)

  const entiteInvestissements =
    db.investissements
      .filter((i) => matchProjet(i.projet_id) && i.categorie !== 'equipement_projet')
      .reduce((s, i) => s + Number(i.valeur_origine || 0), 0) +
    db.lignes_budgetaires
      .filter((l) => matchProjet(l.projet_id) && l.categorie === 'equipement')
      .reduce((s, l) => s + Number(l.montant_decaisse || 0), 0)

  const entiteFondsRoulement = db.lignes_budgetaires
    .filter((l) => matchProjet(l.projet_id) && (l.categorie === 'fonctionnement' || l.categorie === 'personnel'))
    .reduce((s, l) => s + Number(l.montant_decaisse || l.montant_prevu || 0), 0)

  const entiteAutres = db.lignes_budgetaires
    .filter((l) => matchProjet(l.projet_id) && l.categorie === 'suivi_evaluation')
    .reduce((s, l) => s + Number(l.montant_decaisse || l.montant_prevu || 0), 0)

  const benefInvestissements =
    db.investissements
      .filter((i) => matchProjet(i.projet_id) && i.categorie === 'equipement_projet')
      .reduce((s, i) => s + Number(i.valeur_origine || 0), 0) +
    db.activites
      .filter((a) => matchProjet(a.projet_id) && a.type_activite === 'distribution')
      .reduce((s, a) => s + Number(a.cout_reel || a.budget_alloue || 0), 0)

  const benefFondsRoulement =
    db.demandes_fonds
      .filter(
        (d) =>
          matchProjet(d.projet_id) &&
          (d.statut === 'decaissee' || d.statut === 'approuvee_finance') &&
          /roulement|avance|micro|fonds|credit|appui|dotation/i.test(`${d.objet} ${d.beneficiaire_paiement}`)
      )
      .reduce((s, d) => s + Number(d.montant_demande || 0), 0) +
    db.activites
      .filter((a) => matchProjet(a.projet_id) && (a.type_activite === 'accompagnement' || a.type_activite === 'coaching'))
      .reduce((s, a) => s + Number(a.cout_reel || a.budget_alloue || 0), 0) +
    db.ecritures_comptables
      .filter((e) => matchProjet(e.projet_id) && e.compte_sycebnl.startsWith('65'))
      .reduce((s, e) => s + Math.max(0, Number(e.debit || 0) - Number(e.credit || 0)), 0)

  const benefAutres =
    db.activites
      .filter(
        (a) =>
          matchProjet(a.projet_id) &&
          a.type_activite !== 'distribution' &&
          a.type_activite !== 'accompagnement' &&
          a.type_activite !== 'coaching'
      )
      .reduce((s, a) => s + Number(a.cout_reel || a.budget_alloue || 0), 0) +
    db.lignes_budgetaires
      .filter((l) => matchProjet(l.projet_id) && l.categorie === 'activites')
      .reduce((s, l) => s + Number(l.montant_decaisse || 0), 0)

  const entiteTotal = entiteInvestissements + entiteFondsRoulement + entiteAutres
  const benefTotal = benefInvestissements + benefFondsRoulement + benefAutres

  return {
    entiteInvestissements,
    entiteFondsRoulement,
    entiteAutres,
    entiteTotal,
    benefInvestissements,
    benefFondsRoulement,
    benefAutres,
    benefTotal,
    totalGlobal: entiteTotal + benefTotal,
  }
}

export interface LigneQuiRecoitQuoi {
  date: string
  destinataire: string
  typeDestinataire: 'Bénéficiaire' | 'Entité / Tiers'
  programme: string
  projet: string
  categorie: string
  libelle: string
  montant: number
  reference: string
}

export function construireRegistreQuiRecoitQuoi(db: DAssongDatabase): LigneQuiRecoitQuoi[] {
  const rows: LigneQuiRecoitQuoi[] = []
  const getProjProg = (projetId?: string) => {
    const pr = db.projets.find((p) => p.id === projetId)
    const pg = db.programmes.find((g) => g.id === pr?.programme_id)
    return { projet: pr ? `${pr.code}` : 'Siège', programme: pg ? `${pg.code}` : '—' }
  }
  const getBenLabel = (benId?: string, fallback?: string): { label: string; type: 'Bénéficiaire' | 'Entité / Tiers' } => {
    if (benId) {
      const b = db.beneficiaires.find((x) => x.id === benId)
      if (b) return { label: `${b.code} — ${b.nom_complet}`, type: 'Bénéficiaire' }
    }
    return { label: fallback || 'Entité (Siège)', type: 'Entité / Tiers' }
  }

  for (const att of db.attributions || []) {
    const { projet, programme } = getProjProg(att.projet_id)
    const ben = getBenLabel(att.beneficiaire_id)
    rows.push({
      date: att.date_attribution,
      destinataire: ben.label,
      typeDestinataire: ben.type,
      programme,
      projet,
      categorie: att.categorie.replace('_', ' '),
      libelle: att.quantite > 1 ? `${att.libelle} (x${att.quantite})` : att.libelle,
      montant: att.montant,
      reference: att.reference || 'ATTR',
    })
  }

  for (const inv of db.investissements) {
    const { projet, programme } = getProjProg(inv.projet_id)
    const ben = getBenLabel(inv.beneficiaire_id, inv.localisation || 'Entité (Siège)')
    rows.push({
      date: inv.date_acquisition,
      destinataire: ben.label,
      typeDestinataire: ben.type,
      programme,
      projet,
      categorie: 'Investissement',
      libelle: inv.designation,
      montant: inv.valeur_origine,
      reference: inv.code_immo,
    })
  }

  for (const don of db.dotations_dons) {
    const { projet, programme } = getProjProg(don.projet_id)
    const ben = getBenLabel(don.beneficiaire_id, don.affectation || 'Entité')
    rows.push({
      date: don.date_reception,
      destinataire: ben.label,
      typeDestinataire: ben.type,
      programme,
      projet,
      categorie: 'Don / Dotation',
      libelle: `${don.description || don.type_apport} (de ${don.donateur})`,
      montant: don.valeur_estimee,
      reference: don.recu_fiscal_numero,
    })
  }

  for (const df of db.demandes_fonds.filter((d) => d.statut === 'decaissee' || d.statut === 'approuvee_finance')) {
    const { projet, programme } = getProjProg(df.projet_id)
    const ben = getBenLabel(df.beneficiaire_id, df.beneficiaire_paiement)
    rows.push({
      date: df.date_demande,
      destinataire: ben.label,
      typeDestinataire: ben.type,
      programme,
      projet,
      categorie: 'Fonds / Décaissement',
      libelle: df.objet,
      montant: df.montant_demande,
      reference: df.reference,
    })
  }

  for (const act of db.activites) {
    const mt = act.cout_reel || act.budget_alloue
    if (mt <= 0 && (!act.beneficiaire_ids || act.beneficiaire_ids.length === 0)) continue
    const { projet, programme } = getProjProg(act.projet_id)
    if (act.beneficiaire_ids && act.beneficiaire_ids.length > 0) {
      const part = mt / act.beneficiaire_ids.length
      for (const bid of act.beneficiaire_ids) {
        const ben = getBenLabel(bid)
        rows.push({
          date: act.date_debut,
          destinataire: ben.label,
          typeDestinataire: ben.type,
          programme,
          projet,
          categorie: `Activité (${act.type_activite})`,
          libelle: act.titre,
          montant: Math.round(part),
          reference: act.code,
        })
      }
    } else {
      rows.push({
        date: act.date_debut,
        destinataire: `${act.nb_participants_reels || act.nb_participants_prevus} participant(s) (${projet})`,
        typeDestinataire: 'Bénéficiaire',
        programme,
        projet,
        categorie: `Activité (${act.type_activite})`,
        libelle: act.titre,
        montant: mt,
        reference: act.code,
      })
    }
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date))
}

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

  // Synthèse Globale : Investissements, Fonds de roulement & Autres (Entité vs Bénéficiaires) avec %
  const glob = calculerDotationsEntiteEtBeneficiaires(db)
  const fmtPct = (v: number, tot: number) => `${fmt(v)} (${tot > 0 ? Math.round((v / tot) * 100) : 0}%)`
  const yGlob = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: yGlob,
    head: [['SYNTHÈSE GLOBALE — Affectation', 'Investissements', 'Fonds de roulement', 'Autres', 'Total (% Global)']],
    styles: { fontSize: 7.5 },
    body: [
      [
        'Pour l’Entité (structure & fonctionnement)',
        fmtPct(glob.entiteInvestissements, glob.totalGlobal),
        fmtPct(glob.entiteFondsRoulement, glob.totalGlobal),
        fmtPct(glob.entiteAutres, glob.totalGlobal),
        fmtPct(glob.entiteTotal, glob.totalGlobal),
      ],
      [
        'Pour les Bénéficiaires (appuis, kits & activités)',
        fmtPct(glob.benefInvestissements, glob.totalGlobal),
        fmtPct(glob.benefFondsRoulement, glob.totalGlobal),
        fmtPct(glob.benefAutres, glob.totalGlobal),
        fmtPct(glob.benefTotal, glob.totalGlobal),
      ],
      [
        'TOTAL GÉNÉRAL',
        fmtPct(glob.entiteInvestissements + glob.benefInvestissements, glob.totalGlobal),
        fmtPct(glob.entiteFondsRoulement + glob.benefFondsRoulement, glob.totalGlobal),
        fmtPct(glob.entiteAutres + glob.benefAutres, glob.totalGlobal),
        fmtPct(glob.totalGlobal, glob.totalGlobal),
      ],
    ],
  })

  // Par Programme : Investissements, Fonds de roulement & Autres (Entité vs Bénéficiaires) avec %
  const yProg = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: yProg,
    head: [['PAR PROGRAMME', 'Ent. Inv.', 'Ent. FR', 'Ent. Autres', 'Bén. Inv.', 'Bén. FR', 'Bén. Autres', 'Total']],
    styles: { fontSize: 7 },
    body: db.programmes.map((prog) => {
      const pids = db.projets.filter((p) => p.programme_id === prog.id).map((p) => p.id)
      const d = calculerDotationsEntiteEtBeneficiaires(db, pids)
      return [
        `${prog.code} — ${prog.nom}`,
        fmtPct(d.entiteInvestissements, d.totalGlobal),
        fmtPct(d.entiteFondsRoulement, d.totalGlobal),
        fmtPct(d.entiteAutres, d.totalGlobal),
        fmtPct(d.benefInvestissements, d.totalGlobal),
        fmtPct(d.benefFondsRoulement, d.totalGlobal),
        fmtPct(d.benefAutres, d.totalGlobal),
        fmtPct(d.totalGlobal, glob.totalGlobal),
      ]
    }),
  })

  // Par Projet : Investissements, Fonds de roulement & Autres (Entité vs Bénéficiaires) avec %
  const yProj = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: yProj,
    head: [['PAR PROJET', 'Ent. Inv.', 'Ent. FR', 'Ent. Autres', 'Bén. Inv.', 'Bén. FR', 'Bén. Autres', 'Total']],
    styles: { fontSize: 7 },
    body: db.projets.map((pr) => {
      const d = calculerDotationsEntiteEtBeneficiaires(db, [pr.id])
      return [
        `${pr.code} — ${pr.nom}`,
        fmtPct(d.entiteInvestissements, d.totalGlobal),
        fmtPct(d.entiteFondsRoulement, d.totalGlobal),
        fmtPct(d.entiteAutres, d.totalGlobal),
        fmtPct(d.benefInvestissements, d.totalGlobal),
        fmtPct(d.benefFondsRoulement, d.totalGlobal),
        fmtPct(d.benefAutres, d.totalGlobal),
        fmtPct(d.totalGlobal, glob.totalGlobal),
      ]
    }),
  })

  // Qui reçoit Quoi · Combien · Quand
  const registre = construireRegistreQuiRecoitQuoi(db)
  const yReg = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: yReg,
    head: [['QUI REÇOIT QUOI · COMBIEN · QUAND', 'Destinataire', 'Prog./Proj.', 'Nature', 'Libellé', 'Montant']],
    styles: { fontSize: 7 },
    body: registre.slice(0, 40).map((r) => [
      r.date,
      `${r.destinataire} (${r.typeDestinataire})`,
      `${r.programme} / ${r.projet}`,
      r.categorie,
      r.libelle,
      fmt(r.montant),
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

