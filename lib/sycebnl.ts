import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { REFERENTIELS_ONG, type ReferentielOngCode } from './referentiels-ong'
import { formatMontantEspace, formatNombreEspace } from './format'
import type {
  Adherent,
  CompteTresorerie,
  Cotisation,
  CreanceDette,
  DotationDon,
  LigneBilanOuverture,
  LigneBudgetaire,
  OrganisationConfig,
  PersonnelMembre,
  Projet,
} from './types'

export type RegimeSycebnl = 'normal' | 'smt'

export interface EcritureInput {
  date_ecriture: string
  journal: string
  compte_sycebnl: string
  libelle_compte: string
  libelle_ecriture: string
  debit: number
  credit: number
}

export interface MouvementInput {
  date_operation: string
  type_mouvement: 'encaissement' | 'decaissement'
  categorie: string
  libelle: string
  montant: number
}

export interface InvestissementInput {
  code_immo: string
  designation: string
  categorie: string
  valeur_origine: number
  amortissement_cumule: number
}

export interface SubventionInput {
  reference_convention: string
  intitule: string
  montant_accorde: number
  montant_recu: number
  statut: string
}

export interface EtatsSycebnlNormal {
  exercice: number
  bilan: {
    actif: { ref: string; libelle: string; brut: number; amort: number; net: number }[]
    passif: { ref: string; libelle: string; net: number }[]
    totalActifNet: number
    totalPassifNet: number
  }
  compteResultat: {
    ressources: { ref: string; libelle: string; montant: number }[]
    emplois: { ref: string; libelle: string; montant: number }[]
    totalRessources: number
    totalEmplois: number
    excedentOuDeficit: number
  }
  fluxTresorerie: {
    fluxOperationnels: number
    fluxInvestissement: number
    fluxFinancement: number
    variationTresorerie: number
    tresorerieOuverture: number
    tresorerieCloture: number
  }
  notesAnnexes: {
    methodeEtPrincipes: string[]
    subventions: { ref: string; intitule: string; accorde: number; recu: number; reste: number; statut: string }[]
    immobilisations: { code: string; designation: string; categorie: string; brut: number; amort: number; vnc: number }[]
    dons: { recu: string; type: string; donateur: string; valeur: number; affectation: string }[]
    creancesDettes: { type: string; tiers: string; objet: string; echeance: string; total: number; regle: number; reste: number; statut: string }[]
    tresorerie: { code: string; intitule: string; type: string; initial: number; actuel: number }[]
    rhEtAdherents: { effectif: number; masseSalariale: number; nbAdherents: number; cotisationsDues: number; cotisationsPayees: number }
    suiviBudgetaire: { code: string; projet: string; prevu: number; decaisse: number; disponible: number; taux: number }[]
  }
}

export interface LigneBalance {
  compte: string
  libelle: string
  ouvertureDebit: number
  ouvertureCredit: number
  mvtDebit: number
  mvtCredit: number
  clotureDebit: number
  clotureCredit: number
}

export interface BalanceGenerale {
  lignes: LigneBalance[]
  totaux: {
    ouvertureDebit: number
    ouvertureCredit: number
    mvtDebit: number
    mvtCredit: number
    clotureDebit: number
    clotureCredit: number
  }
  equilibree: boolean
}

export function calculerBalanceGenerale(
  ecritures: EcritureInput[],
  bilanOuverture: LigneBilanOuverture[] = []
): BalanceGenerale {
  const map = new Map<string, LigneBalance>()
  const getOrCreate = (compte: string, libelle: string): LigneBalance => {
    const key = compte.trim() || '000'
    let row = map.get(key)
    if (!row) {
      row = {
        compte: key,
        libelle: libelle || `Compte ${key}`,
        ouvertureDebit: 0,
        ouvertureCredit: 0,
        mvtDebit: 0,
        mvtCredit: 0,
        clotureDebit: 0,
        clotureCredit: 0,
      }
      map.set(key, row)
    } else if (!row.libelle && libelle) {
      row.libelle = libelle
    }
    return row
  }

  const hasAn = ecritures.some((e) => e.journal === 'AN')
  if (!hasAn && bilanOuverture.length > 0) {
    for (const b of bilanOuverture) {
      const row = getOrCreate(b.compte, b.libelle)
      if (b.cote === 'actif') {
        row.ouvertureDebit += Number(b.montant_net || 0)
      } else {
        row.ouvertureCredit += Number(b.montant_net || 0)
      }
    }
  }

  for (const e of ecritures) {
    const row = getOrCreate(e.compte_sycebnl, e.libelle_compte)
    if (e.journal === 'AN') {
      row.ouvertureDebit += Number(e.debit || 0)
      row.ouvertureCredit += Number(e.credit || 0)
    } else {
      row.mvtDebit += Number(e.debit || 0)
      row.mvtCredit += Number(e.credit || 0)
    }
  }

  const lignes = Array.from(map.values())
    .map((r) => {
      const net = r.ouvertureDebit - r.ouvertureCredit + (r.mvtDebit - r.mvtCredit)
      return {
        ...r,
        clotureDebit: net > 0 ? net : 0,
        clotureCredit: net < 0 ? -net : 0,
      }
    })
    .sort((a, b) => a.compte.localeCompare(b.compte))

  const totaux = lignes.reduce(
    (acc, r) => ({
      ouvertureDebit: acc.ouvertureDebit + r.ouvertureDebit,
      ouvertureCredit: acc.ouvertureCredit + r.ouvertureCredit,
      mvtDebit: acc.mvtDebit + r.mvtDebit,
      mvtCredit: acc.mvtCredit + r.mvtCredit,
      clotureDebit: acc.clotureDebit + r.clotureDebit,
      clotureCredit: acc.clotureCredit + r.clotureCredit,
    }),
    { ouvertureDebit: 0, ouvertureCredit: 0, mvtDebit: 0, mvtCredit: 0, clotureDebit: 0, clotureCredit: 0 }
  )

  const equilibree =
    Math.abs(totaux.clotureDebit - totaux.clotureCredit) < 1 &&
    Math.abs(totaux.mvtDebit - totaux.mvtCredit) < 1

  return { lignes, totaux, equilibree }
}

export interface EtatsSycebnlSmt {
  exercice: number
  recettes: { categorie: string; montant: number }[]
  depenses: { categorie: string; montant: number }[]
  totalRecettes: number
  totalDepenses: number
  soldeOuverture: number
  variation: number
  soldeCloture: number
  biensEtCreances: {
    immobilisationsNettes: number
    subventionsARecevoir: number
    totalDonsExercice: number
  }
}

function sumAccounts(ecritures: EcritureInput[], prefixes: string[], mode: 'debit-credit' | 'credit-debit'): number {
  return ecritures.reduce((acc, e) => {
    if (!prefixes.some((p) => e.compte_sycebnl.startsWith(p))) return acc
    return acc + (mode === 'debit-credit' ? Number(e.debit) - Number(e.credit) : Number(e.credit) - Number(e.debit))
  }, 0)
}

export function calculerSycebnlNormal(params: {
  exercice: number
  ecritures: EcritureInput[]
  investissements: InvestissementInput[]
  subventions: SubventionInput[]
  dons?: DotationDon[]
  projets?: Projet[]
  lignesBudgetaires?: LigneBudgetaire[]
  creancesDettes?: CreanceDette[]
  comptesTresorerie?: CompteTresorerie[]
  personnel?: PersonnelMembre[]
  adherents?: Adherent[]
  cotisations?: Cotisation[]
  soldeTresorerieOuverture?: number
  soldeTresorerieActuel: number
}): EtatsSycebnlNormal {
  const {
    exercice,
    ecritures,
    investissements,
    subventions,
    dons = [],
    projets = [],
    lignesBudgetaires = [],
    creancesDettes = [],
    comptesTresorerie = [],
    personnel = [],
    adherents = [],
    cotisations: cotisationsListe = [],
    soldeTresorerieOuverture = 0,
    soldeTresorerieActuel,
  } = params

  const immoBrut = investissements.reduce((s, i) => s + Number(i.valeur_origine || 0), 0)
  const immoAmort = investissements.reduce((s, i) => s + Number(i.amortissement_cumule || 0), 0)
  const immoNet = Math.max(0, immoBrut - immoAmort)

  const creancesBailleurs = subventions.reduce(
    (s, sub) => s + Math.max(0, Number(sub.montant_accorde) - Number(sub.montant_recu)),
    0
  )
  const autresCreances = Math.max(0, sumAccounts(ecritures, ['41', '42', '46', '47'], 'debit-credit'))
  const tresorerieActif = Math.max(0, soldeTresorerieActuel)

  // Ressources & Emplois (Classes 7 et 6)
  const cotisations = Math.max(0, sumAccounts(ecritures, ['756', '70'], 'credit-debit'))
  const subventionsExploit = Math.max(0, sumAccounts(ecritures, ['71'], 'credit-debit'))
  const donsLegs = Math.max(0, sumAccounts(ecritures, ['754', '758'], 'credit-debit'))
  const reprisesFondsDedies = Math.max(0, sumAccounts(ecritures, ['79'], 'credit-debit'))
  const produitsFinanciers = Math.max(0, sumAccounts(ecritures, ['77'], 'credit-debit'))

  const achatsFournitures = Math.max(0, sumAccounts(ecritures, ['60'], 'debit-credit'))
  const servicesExterieurs = Math.max(0, sumAccounts(ecritures, ['61', '62', '63'], 'debit-credit'))
  const chargesPersonnel = Math.max(0, sumAccounts(ecritures, ['66'], 'debit-credit'))
  const aidesBoursesBenevoles = Math.max(0, sumAccounts(ecritures, ['65'], 'debit-credit'))
  const dotationsAmort = Math.max(0, sumAccounts(ecritures, ['68'], 'debit-credit'))

  const totalRessources = cotisations + subventionsExploit + donsLegs + reprisesFondsDedies + produitsFinanciers
  const totalEmplois = achatsFournitures + servicesExterieurs + chargesPersonnel + aidesBoursesBenevoles + dotationsAmort
  const excedentOuDeficit = totalRessources - totalEmplois

  // Passif
  const fondsAssociatifs = Math.max(0, sumAccounts(ecritures, ['10'], 'credit-debit'))
  const reserves = Math.max(0, sumAccounts(ecritures, ['11', '12'], 'credit-debit'))
  const subventionsInvest = Math.max(0, sumAccounts(ecritures, ['14'], 'credit-debit'))
  const fondsDedies = Math.max(0, sumAccounts(ecritures, ['167', '19'], 'credit-debit'))
  const dettesFournisseursEtAutres = Math.max(0, sumAccounts(ecritures, ['40', '42', '43', '44'], 'credit-debit'))

  const actif = [
    { ref: 'AA', libelle: 'Immobilisations incorporelles & corporelles', brut: immoBrut, amort: immoAmort, net: immoNet },
    { ref: 'BA', libelle: 'Subventions à recevoir & créances bailleurs', brut: creancesBailleurs, amort: 0, net: creancesBailleurs },
    { ref: 'BB', libelle: 'Autres créances et comptes de régularisation', brut: autresCreances, amort: 0, net: autresCreances },
    { ref: 'TA', libelle: 'Trésorerie-Actif (Banques, Caisses, Mobile Money)', brut: tresorerieActif, amort: 0, net: tresorerieActif },
  ]
  const totalActifNet = actif.reduce((s, r) => s + r.net, 0)

  const passif = [
    { ref: 'CA', libelle: 'Fonds associatifs et dotations sans droit de reprise', net: fondsAssociatifs },
    { ref: 'CB', libelle: 'Réserves et report à nouveau', net: reserves },
    { ref: 'CC', libelle: 'Excédent ou Déficit de l’exercice', net: excedentOuDeficit },
    { ref: 'CD', libelle: 'Subventions d’investissement', net: subventionsInvest },
    { ref: 'DA', libelle: 'Fonds dédiés & provisions pour risques', net: fondsDedies },
    { ref: 'EA', libelle: 'Dettes fournisseurs, fiscales et sociales', net: dettesFournisseursEtAutres },
  ]
  const totalPassifNet = passif.reduce((s, r) => s + r.net, 0)

  const fluxOperationnels = totalRessources - (totalEmplois - dotationsAmort)
  const fluxInvestissement = -immoBrut
  const fluxFinancement = fondsAssociatifs + subventionsInvest

  return {
    exercice,
    bilan: { actif, passif, totalActifNet, totalPassifNet },
    compteResultat: {
      ressources: [
        { ref: 'RA', libelle: 'Cotisations des membres et adhérents', montant: cotisations },
        { ref: 'RB', libelle: 'Subventions d’exploitation et contributions publiques', montant: subventionsExploit },
        { ref: 'RC', libelle: 'Dons, legs, mécénats et aides privées', montant: donsLegs },
        { ref: 'RD', libelle: 'Reprises de fonds dédiés et provisions', montant: reprisesFondsDedies },
        { ref: 'RE', libelle: 'Produits financiers et autres ressources', montant: produitsFinanciers },
      ],
      emplois: [
        { ref: 'EA', libelle: 'Achats de fournitures et consommables de projets', montant: achatsFournitures },
        { ref: 'EB', libelle: 'Services extérieurs, loyers, missions & formations', montant: servicesExterieurs },
        { ref: 'EC', libelle: 'Charges de personnel et indemnités', montant: chargesPersonnel },
        { ref: 'ED', libelle: 'Aides, bourses et appuis versés aux bénéficiaires', montant: aidesBoursesBenevoles },
        { ref: 'EE', libelle: 'Dotations aux amortissements et provisions', montant: dotationsAmort },
      ],
      totalRessources,
      totalEmplois,
      excedentOuDeficit,
    },
    fluxTresorerie: {
      fluxOperationnels,
      fluxInvestissement,
      fluxFinancement,
      variationTresorerie: fluxOperationnels + fluxInvestissement + fluxFinancement,
      tresorerieOuverture: soldeTresorerieOuverture,
      tresorerieCloture: tresorerieActif,
    },
    notesAnnexes: {
      methodeEtPrincipes: [
        `Exercice comptable : ${exercice} (durée 12 mois).`,
        'Comptabilité d’engagement selon le référentiel EBNL applicable (SYCEBNL OHADA ou norme nationale retenue).',
        'Les immobilisations sont évaluées au coût historique d’acquisition et amorties selon le mode linéaire.',
        'Les subventions d’exploitation et dons sont rattachés à l’exercice de réception ou de réalisation des activités.',
        'Les contributions volontaires en nature sont valorisées au coût estimé de remplacement et suivies en annexe.',
      ],
      subventions: subventions.map((s) => ({
        ref: s.reference_convention,
        intitule: s.intitule,
        accorde: s.montant_accorde,
        recu: s.montant_recu,
        reste: Math.max(0, s.montant_accorde - s.montant_recu),
        statut: s.statut,
      })),
      immobilisations: investissements.map((i) => ({
        code: i.code_immo,
        designation: i.designation,
        categorie: i.categorie,
        brut: i.valeur_origine,
        amort: i.amortissement_cumule,
        vnc: Math.max(0, i.valeur_origine - i.amortissement_cumule),
      })),
      dons: dons.map((d) => ({
        recu: d.recu_fiscal_numero,
        type: d.type_apport,
        donateur: d.donateur,
        valeur: d.valeur_estimee,
        affectation: d.affectation,
      })),
      creancesDettes: creancesDettes.map((cd) => ({
        type: cd.type_ecriture === 'creance' ? 'Créance' : 'Dette',
        tiers: cd.tiers,
        objet: cd.objet,
        echeance: cd.date_echeance,
        total: cd.montant_total,
        regle: cd.montant_regle,
        reste: Math.max(0, cd.montant_total - cd.montant_regle),
        statut: cd.statut,
      })),
      tresorerie: comptesTresorerie.map((c) => ({
        code: c.code,
        intitule: c.intitule,
        type: c.type_compte,
        initial: c.solde_initial,
        actuel: c.solde_actuel,
      })),
      rhEtAdherents: {
        effectif: personnel.filter((p) => p.statut === 'actif').length,
        masseSalariale: personnel.filter((p) => p.statut === 'actif').reduce((s, p) => s + p.salaire_brut, 0),
        nbAdherents: adherents.length,
        cotisationsDues: cotisationsListe.reduce((s, c) => s + c.montant_du, 0),
        cotisationsPayees: cotisationsListe.reduce((s, c) => s + c.montant_paye, 0),
      },
      suiviBudgetaire: projets.map((p) => {
        const lignes = lignesBudgetaires.filter((l) => l.projet_id === p.id)
        const prevu = lignes.reduce((s, l) => s + l.montant_prevu, 0)
        const decaisse = lignes.reduce((s, l) => s + l.montant_decaisse, 0)
        return {
          code: p.code,
          projet: p.nom,
          prevu,
          decaisse,
          disponible: prevu - decaisse,
          taux: prevu > 0 ? Math.round((decaisse / prevu) * 100) : 0,
        }
      }),
    },
  }
}

export function calculerSycebnlSmt(params: {
  exercice: number
  mouvements: MouvementInput[]
  soldeOuverture: number
  investissements?: InvestissementInput[]
  subventions?: SubventionInput[]
  dons?: DotationDon[]
}): EtatsSycebnlSmt {
  const { exercice, mouvements, soldeOuverture, investissements = [], subventions = [], dons = [] } = params
  const mapRec = new Map<string, number>()
  const mapDep = new Map<string, number>()

  for (const m of mouvements) {
    const cat = m.categorie || 'Autres'
    if (m.type_mouvement === 'encaissement') {
      mapRec.set(cat, (mapRec.get(cat) || 0) + Number(m.montant))
    } else {
      mapDep.set(cat, (mapDep.get(cat) || 0) + Number(m.montant))
    }
  }

  const recettes = Array.from(mapRec.entries()).map(([categorie, montant]) => ({ categorie, montant }))
  const depenses = Array.from(mapDep.entries()).map(([categorie, montant]) => ({ categorie, montant }))
  const totalRecettes = recettes.reduce((s, r) => s + r.montant, 0)
  const totalDepenses = depenses.reduce((s, d) => s + d.montant, 0)
  const variation = totalRecettes - totalDepenses

  return {
    exercice,
    recettes,
    depenses,
    totalRecettes,
    totalDepenses,
    soldeOuverture,
    variation,
    soldeCloture: soldeOuverture + variation,
    biensEtCreances: {
      immobilisationsNettes: investissements.reduce((s, i) => s + Math.max(0, i.valeur_origine - i.amortissement_cumule), 0),
      subventionsARecevoir: subventions.reduce((s, sub) => s + Math.max(0, sub.montant_accorde - sub.montant_recu), 0),
      totalDonsExercice: dons.reduce((s, d) => s + d.valeur_estimee, 0),
    },
  }
}

export function exporterLiasseSycebnlPDF(params: {
  organisation: OrganisationConfig
  regime: RegimeSycebnl
  referentiel?: ReferentielOngCode
  normal?: EtatsSycebnlNormal
  smt?: EtatsSycebnlSmt
}) {
  const { organisation, regime, normal, smt } = params
  const ref = REFERENTIELS_ONG[params.referentiel || 'OHADA']
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, ref.devise)
  const num = (n: number) => formatNombreEspace(n)

  // PAGE 1 : Fiche d'identification
  doc.setFontSize(14)
  doc.text(ref.titreLiasse, 14, 18)
  doc.setFontSize(10)
  doc.text(`Système : ${regime === 'normal' ? 'Système Normal' : 'Système Minimal de Trésorerie (SMT)'}`, 14, 25)

  autoTable(doc, {
    startY: 32,
    head: [['PAGE 1 — FICHE D’IDENTIFICATION & RÉFÉRENTIEL', 'Renseignements']],
    body: [
      ['Dénomination officielle', `${organisation.nom} (${organisation.sigle || '—'})`],
      ['Type de structure', organisation.type_structure.toUpperCase()],
      ['N° Récépissé / Agrément', organisation.numero_recepisse || '—'],
      ['Pays / Adresse', `${organisation.pays} — ${organisation.adresse || '—'}`],
      ['Contact', `${organisation.telephone || ''} ${organisation.email || ''}`],
      ['Exercice comptable', String(organisation.exercice_courant)],
      ['Référentiel appliqué', `${ref.norme} (${ref.autorite})`],
      ['Devise d’édition', ref.devise],
    ],
  })

  if (regime === 'normal' && normal) {
    // PAGE 2 : Bilan
    doc.addPage()
    doc.setFontSize(12)
    doc.text(`PAGE 2 — ${ref.titreBilan}`, 14, 18)
    autoTable(doc, {
      startY: 24,
      head: [['Réf', 'ACTIF', 'Brut', 'Amort.', `Net (${ref.devise})`]],
      body: [
        ...normal.bilan.actif.map((r) => [r.ref, r.libelle, num(r.brut), num(r.amort), fmt(r.net)]),
        ['', 'TOTAL ACTIF NET', '', '', fmt(normal.bilan.totalActifNet)],
      ],
    })
    const yAfterActif = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
    autoTable(doc, {
      startY: yAfterActif,
      head: [['Réf', 'PASSIF', `Net (${ref.devise})`]],
      body: [
        ...normal.bilan.passif.map((r) => [r.ref, r.libelle, fmt(r.net)]),
        ['', 'TOTAL PASSIF NET', fmt(normal.bilan.totalPassifNet)],
      ],
    })

    // PAGE 3 : Compte de Résultat
    doc.addPage()
    doc.setFontSize(12)
    doc.text(`PAGE 3 — ${ref.titreResultat}`, 14, 18)
    autoTable(doc, {
      startY: 24,
      head: [['Réf', 'Rubrique', `Montant (${ref.devise})`]],
      body: [
        ...normal.compteResultat.ressources.map((r) => [r.ref, r.libelle, fmt(r.montant)]),
        ['', ref.labelRessources, fmt(normal.compteResultat.totalRessources)],
        ...normal.compteResultat.emplois.map((e) => [e.ref, e.libelle, fmt(e.montant)]),
        ['', ref.labelEmplois, fmt(normal.compteResultat.totalEmplois)],
        ['', ref.labelResultat, fmt(normal.compteResultat.excedentOuDeficit)],
      ],
    })

    // PAGE 4 : Flux de Trésorerie
    doc.addPage()
    doc.setFontSize(12)
    doc.text(`PAGE 4 — ${ref.titreFlux}`, 14, 18)
    autoTable(doc, {
      startY: 24,
      head: [['Agrégat de trésorerie', `Montant (${ref.devise})`]],
      body: [
        ['Flux de trésorerie liés aux activités opérationnelles', fmt(normal.fluxTresorerie.fluxOperationnels)],
        ['Flux de trésorerie liés aux activités d’investissement', fmt(normal.fluxTresorerie.fluxInvestissement)],
        ['Flux de trésorerie liés aux activités de financement', fmt(normal.fluxTresorerie.fluxFinancement)],
        ['Variation nette de trésorerie', fmt(normal.fluxTresorerie.variationTresorerie)],
        ['Trésorerie à l’ouverture de l’exercice', fmt(normal.fluxTresorerie.tresorerieOuverture)],
        ['Trésorerie à la clôture de l’exercice', fmt(normal.fluxTresorerie.tresorerieCloture)],
      ],
    })

    // PAGE 5 : Notes Annexes Complètes (Notes 1 à 8)
    doc.addPage()
    doc.setFontSize(12)
    doc.text(`PAGE 5 — ${ref.titreAnnexe} (Notes 1 à 8)`, 14, 18)

    autoTable(doc, {
      startY: 24,
      head: [['Note 1 — Règles & Méthodes Comptables']],
      body: normal.notesAnnexes.methodeEtPrincipes.map((m) => [m]),
    })

    const yImm = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
    autoTable(doc, {
      startY: yImm,
      head: [['Note 2 — Code', 'Immobilisation', 'Catégorie', 'Brut', 'Amort. cumulé', 'VNC']],
      body: normal.notesAnnexes.immobilisations.map((i) => [i.code, i.designation, i.categorie, fmt(i.brut), fmt(i.amort), fmt(i.vnc)]),
    })

    const ySub = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
    autoTable(doc, {
      startY: ySub,
      head: [['Note 3 — Convention', 'Subvention', 'Accordé', 'Encaissé', 'Reste à recevoir']],
      body: normal.notesAnnexes.subventions.map((s) => [s.ref, s.intitule, fmt(s.accorde), fmt(s.recu), fmt(s.reste)]),
    })

    const yDon = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
    autoTable(doc, {
      startY: yDon,
      head: [['Note 4 — Reçu', 'Type apport', 'Donateur', 'Affectation', 'Valeur']],
      body: normal.notesAnnexes.dons.map((d) => [d.recu, d.type, d.donateur, d.affectation, fmt(d.valeur)]),
    })

    const yCd = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
    autoTable(doc, {
      startY: yCd,
      head: [['Note 5 — Type', 'Tiers', 'Objet', 'Échéance', 'Total', 'Reste']],
      body: normal.notesAnnexes.creancesDettes.map((c) => [c.type, c.tiers, c.objet, c.echeance, fmt(c.total), fmt(c.reste)]),
    })

    const yTr = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
    autoTable(doc, {
      startY: yTr,
      head: [['Note 6 — Compte', 'Intitulé Trésorerie', 'Type', 'Solde ouverture', 'Solde clôture']],
      body: normal.notesAnnexes.tresorerie.map((t) => [t.code, t.intitule, t.type, fmt(t.initial), fmt(t.actuel)]),
    })

    const yRh = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
    autoTable(doc, {
      startY: yRh,
      head: [['Note 7 — Effectifs, RH & Adhérents', 'Valeur']],
      body: [
        ['Effectif salarié actif', `${normal.notesAnnexes.rhEtAdherents.effectif} collaborateur(s)`],
        ['Masse salariale mensuelle', fmt(normal.notesAnnexes.rhEtAdherents.masseSalariale)],
        ['Nombre d’adhérents inscrits', `${normal.notesAnnexes.rhEtAdherents.nbAdherents} membre(s)`],
        ['Cotisations dues / encaissées', `${fmt(normal.notesAnnexes.rhEtAdherents.cotisationsDues)} / ${fmt(normal.notesAnnexes.rhEtAdherents.cotisationsPayees)}`],
      ],
    })

    const yBud = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
    autoTable(doc, {
      startY: yBud,
      head: [['Note 8 — Projet', 'Budget prévu', 'Décaissé', 'Disponible', 'Taux']],
      body: normal.notesAnnexes.suiviBudgetaire.map((b) => [`${b.code} — ${b.projet}`, fmt(b.prevu), fmt(b.decaisse), fmt(b.disponible), `${b.taux}%`]),
    })
  } else if (smt) {
    // PAGE 2 SMT : Recettes & Dépenses
    doc.addPage()
    doc.setFontSize(12)
    doc.text(`PAGE 2 — ÉTAT DES RECETTES & DÉPENSES (SMT — ${ref.nomCourt})`, 14, 18)
    autoTable(doc, {
      startY: 24,
      head: [['Nature', 'Catégorie', `Montant (${ref.devise})`]],
      body: [
        ...smt.recettes.map((r) => ['Recette (+)', r.categorie, fmt(r.montant)]),
        ['TOTAL', 'Total Recettes', fmt(smt.totalRecettes)],
        ...smt.depenses.map((d) => ['Dépense (-)', d.categorie, fmt(d.montant)]),
        ['TOTAL', 'Total Dépenses', fmt(smt.totalDepenses)],
        ['SOLDE', 'Trésorerie Ouverture', fmt(smt.soldeOuverture)],
        ['SOLDE', 'Variation nette', fmt(smt.variation)],
        ['SOLDE', 'Trésorerie Clôture', fmt(smt.soldeCloture)],
      ],
    })

    // PAGE 3 SMT : État des Biens, Créances & Dons
    doc.addPage()
    doc.setFontSize(12)
    doc.text(`PAGE 3 — ÉTAT SIMPLIFIÉ DES BIENS, CRÉANCES & DONS (SMT)`, 14, 18)
    autoTable(doc, {
      startY: 24,
      head: [['Poste patrimonial simplifié', `Valeur (${ref.devise})`]],
      body: [
        ['Valeur nette des immobilisations & équipements', fmt(smt.biensEtCreances.immobilisationsNettes)],
        ['Subventions accordées restant à encaisser', fmt(smt.biensEtCreances.subventionsARecevoir)],
        ['Total des dotations & dons de l’exercice', fmt(smt.biensEtCreances.totalDonsExercice)],
      ],
    })
  }

  doc.save(`liasse-complete-${ref.code.toLowerCase()}-${regime}-${Date.now()}.pdf`)
}
