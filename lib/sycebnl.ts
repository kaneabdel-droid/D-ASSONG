import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { REFERENTIELS_ONG, type ReferentielOngCode } from './referentiels-ong'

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
    tresorerieCloture: number
  }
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
  soldeTresorerieActuel: number
}): EtatsSycebnlNormal {
  const { exercice, ecritures, investissements, subventions, soldeTresorerieActuel } = params

  const immoBrut = investissements.reduce((s, i) => s + Number(i.valeur_origine || 0), 0)
  const immoAmort = investissements.reduce((s, i) => s + Number(i.amortissement_cumule || 0), 0)
  const immoNet = Math.max(0, immoBrut - immoAmort)

  const creancesBailleurs = subventions.reduce(
    (s, sub) => s + Math.max(0, Number(sub.montant_accorde) - Number(sub.montant_recu)),
    0
  )
  const autresCreances = Math.max(0, sumAccounts(ecritures, ['41', '42', '46', '47'], 'debit-credit'))
  const tresorerieActif = Math.max(0, soldeTresorerieActuel)

  // Ressources & Emplois (Classes 7 et 6 SYCEBNL)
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

  // Passif SYCEBNL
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
      fluxOperationnels: totalRessources - (totalEmplois - dotationsAmort),
      fluxInvestissement: -immoBrut,
      fluxFinancement: fondsAssociatifs + subventionsInvest,
      variationTresorerie: totalRessources - (totalEmplois - dotationsAmort) - immoBrut + fondsAssociatifs + subventionsInvest,
      tresorerieCloture: tresorerieActif,
    },
  }
}

export function calculerSycebnlSmt(params: {
  exercice: number
  mouvements: MouvementInput[]
  soldeOuverture: number
}): EtatsSycebnlSmt {
  const { exercice, mouvements, soldeOuverture } = params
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
  }
}

export function exporterLiasseSycebnlPDF(params: {
  organisationNom: string
  regime: RegimeSycebnl
  referentiel?: ReferentielOngCode
  normal?: EtatsSycebnlNormal
  smt?: EtatsSycebnlSmt
}) {
  const ref = REFERENTIELS_ONG[params.referentiel || 'OHADA']
  const doc = new jsPDF()
  const fmt = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} ${ref.devise}`

  doc.setFontSize(14)
  doc.text(`${ref.titreLiasse} (${params.regime === 'normal' ? 'SYSTÈME NORMAL' : 'SMT'})`, 14, 18)
  doc.setFontSize(9.5)
  doc.text(`Organisation : ${params.organisationNom} | Norme : ${ref.norme}`, 14, 25)
  doc.text(`Autorité : ${ref.autorite} | Édité via D-ASSONG (Suite DembaSolution)`, 14, 30)

  if (params.regime === 'normal' && params.normal) {
    const n = params.normal
    autoTable(doc, {
      startY: 36,
      head: [['Réf', `${ref.titreBilan} — ACTIF`, 'Brut', 'Amort.', `Net (${ref.devise})`]],
      body: [
        ...n.bilan.actif.map((r) => [r.ref, r.libelle, fmt(r.brut), fmt(r.amort), fmt(r.net)]),
        ['', 'TOTAL ACTIF NET', '', '', fmt(n.bilan.totalActifNet)],
      ],
    })
    const yAfterActif = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
    autoTable(doc, {
      startY: yAfterActif,
      head: [['Réf', `${ref.titreBilan} — PASSIF`, `Net (${ref.devise})`]],
      body: [
        ...n.bilan.passif.map((r) => [r.ref, r.libelle, fmt(r.net)]),
        ['', 'TOTAL PASSIF NET', fmt(n.bilan.totalPassifNet)],
      ],
    })
    doc.addPage()
    autoTable(doc, {
      startY: 20,
      head: [['Réf', ref.titreResultat, `Montant (${ref.devise})`]],
      body: [
        ...n.compteResultat.ressources.map((r) => [r.ref, r.libelle, fmt(r.montant)]),
        ['', ref.labelRessources, fmt(n.compteResultat.totalRessources)],
        ...n.compteResultat.emplois.map((e) => [e.ref, e.libelle, fmt(e.montant)]),
        ['', ref.labelEmplois, fmt(n.compteResultat.totalEmplois)],
        ['', ref.labelResultat, fmt(n.compteResultat.excedentOuDeficit)],
      ],
    })
  } else if (params.smt) {
    const s = params.smt
    autoTable(doc, {
      startY: 36,
      head: [['Nature', `Catégorie (${ref.nomCourt} — SMT)`, `Montant (${ref.devise})`]],
      body: [
        ...s.recettes.map((r) => ['Recette', r.categorie, fmt(r.montant)]),
        ['TOTAL', 'Total Recettes', fmt(s.totalRecettes)],
        ...s.depenses.map((d) => ['Dépense', d.categorie, fmt(d.montant)]),
        ['TOTAL', 'Total Dépenses', fmt(s.totalDepenses)],
        ['SOLDE', 'Trésorerie Ouverture', fmt(s.soldeOuverture)],
        ['SOLDE', 'Variation nette', fmt(s.variation)],
        ['SOLDE', 'Trésorerie Clôture', fmt(s.soldeCloture)],
      ],
    })
  }

  doc.save(`etats-financiers-${ref.code.toLowerCase()}-${params.regime}-${Date.now()}.pdf`)
}

