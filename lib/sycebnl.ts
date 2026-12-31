import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { REFERENTIELS_ONG, type ReferentielOngCode } from './referentiels-ong'
import { formatMontantEspace, formatNombreEspace } from './format'
import type { NoteAnnexeItem } from './notes-annexes-sycebnl'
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
    actif: { ref: string; note: string; libelle: string; brut: number; amort: number; net: number; netN1: number }[]
    passif: { ref: string; note: string; libelle: string; net: number; netN1: number }[]
    totalActifNet: number
    totalPassifNet: number
  }
  compteResultat: {
    ressources: { ref: string; note: string; libelle: string; montant: number; montantN1: number }[]
    emplois: { ref: string; note: string; libelle: string; montant: number; montantN1: number }[]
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
  bilanOuverture?: LigneBilanOuverture[]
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
  modeNotes?: 'association_ordre' | 'projet'
}): EtatsSycebnlNormal {
  const {
    exercice,
    ecritures,
    bilanOuverture = [],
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
    modeNotes = 'association_ordre',
  } = params

  const balance = calculerBalanceGenerale(ecritures, bilanOuverture)

  let immoBrut = 0
  let immoAmort = 0
  let creancesBailleurs = 0
  let autresCreances = 0
  let tresorerieActif = 0

  let cotisations = 0
  let subventionsExploit = 0
  let donsLegs = 0
  let reprisesFondsDedies = 0
  let produitsFinanciers = 0

  let achatsFournitures = 0
  let servicesExterieurs = 0
  let chargesPersonnel = 0
  let aidesBoursesBenevoles = 0
  let dotationsAmort = 0

  let fondsAssociatifs = 0
  let reserves = 0
  let subventionsInvest = 0
  let fondsDedies = 0
  let dettesFournisseursEtAutres = 0

  if (balance.lignes.length > 0) {
    for (const row of balance.lignes) {
      const c = row.compte.trim()
      const net = row.clotureDebit - row.clotureCredit // >0 solde débiteur, <0 solde créditeur
      const creditNet = -net

      if (c.startsWith('7') || ['82', '84', '86', '88'].some((p) => c.startsWith(p))) {
        if (c.startsWith('756') || c.startsWith('70')) cotisations += creditNet
        else if (c.startsWith('71')) subventionsExploit += creditNet
        else if (c.startsWith('78') || c.startsWith('79')) reprisesFondsDedies += creditNet
        else if (c.startsWith('77') || c.startsWith('8')) produitsFinanciers += creditNet
        else donsLegs += creditNet
      } else if (c.startsWith('6') || c.startsWith('8')) {
        if (c.startsWith('60')) achatsFournitures += net
        else if (c.startsWith('61') || c.startsWith('62') || c.startsWith('63')) servicesExterieurs += net
        else if (c.startsWith('66')) chargesPersonnel += net
        else if (c.startsWith('68')) dotationsAmort += net
        else aidesBoursesBenevoles += net
      } else if (c.startsWith('2')) {
        if (c.startsWith('28') || c.startsWith('29')) immoAmort += creditNet
        else immoBrut += net
      } else if (c.startsWith('3') || c.startsWith('41') || c.startsWith('45')) {
        if (net >= 0) creancesBailleurs += net
        else dettesFournisseursEtAutres += creditNet
      } else if (c.startsWith('4')) {
        if (net >= 0) autresCreances += net
        else dettesFournisseursEtAutres += creditNet
      } else if (c.startsWith('5')) {
        if (net >= 0) tresorerieActif += net
        else dettesFournisseursEtAutres += creditNet
      } else if (c.startsWith('10')) {
        fondsAssociatifs += creditNet
      } else if (c.startsWith('11') || c.startsWith('12')) {
        reserves += creditNet
      } else if (c.startsWith('13') || c.startsWith('14') || c.startsWith('15')) {
        subventionsInvest += creditNet
      } else if (c.startsWith('1')) {
        fondsDedies += creditNet
      } else {
        if (net >= 0) autresCreances += net
        else dettesFournisseursEtAutres += creditNet
      }
    }
  } else {
    immoBrut = investissements.reduce((s, i) => s + Number(i.valeur_origine || 0), 0)
    immoAmort = investissements.reduce((s, i) => s + Number(i.amortissement_cumule || 0), 0)
    creancesBailleurs = subventions.reduce(
      (s, sub) => s + Math.max(0, Number(sub.montant_accorde) - Number(sub.montant_recu)),
      0
    )
    tresorerieActif = Math.max(0, soldeTresorerieActuel)
  }

  const immoNet = immoBrut - immoAmort
  const totalRessources = cotisations + subventionsExploit + donsLegs + reprisesFondsDedies + produitsFinanciers
  const totalEmplois = achatsFournitures + servicesExterieurs + chargesPersonnel + aidesBoursesBenevoles + dotationsAmort
  const excedentOuDeficit = totalRessources - totalEmplois

  const isProjet = modeNotes === 'projet'

  const actif = [
    { ref: 'AA', note: isProjet ? '3' : '5A–5H', libelle: 'Immobilisations incorporelles, terrains, bâtiments & équipements', brut: immoBrut, amort: immoAmort, net: immoNet, netN1: 0 },
    { ref: 'BA', note: isProjet ? '5' : '9/10', libelle: isProjet ? 'Avances & créances bailleurs' : 'Adhérents, clients-usagers & créances bailleurs', brut: creancesBailleurs, amort: 0, net: creancesBailleurs, netN1: 0 },
    { ref: 'BB', note: isProjet ? '5' : '10', libelle: 'Autres créances et comptes de régularisation Actif', brut: autresCreances, amort: 0, net: autresCreances, netN1: 0 },
    { ref: 'TA', note: isProjet ? '6' : '13', libelle: isProjet ? 'Trésorerie du projet (Comptes désignés & caisses)' : 'Disponibilités (Banques, Caisses, Mobile Money)', brut: tresorerieActif, amort: 0, net: tresorerieActif, netN1: soldeTresorerieOuverture },
  ]
  const totalActifNet = actif.reduce((s, r) => s + r.net, 0)

  const passif = [
    { ref: 'CA', note: isProjet ? '7' : '15', libelle: isProjet ? 'Fonds de financement reçus des bailleurs' : 'Dotation et fonds associatifs sans droit de reprise', net: fondsAssociatifs, netN1: 0 },
    { ref: 'CB', note: isProjet ? '7' : '16', libelle: 'Réserves et report à nouveau (+ ou -)', net: reserves, netN1: 0 },
    { ref: 'CC', note: isProjet ? '17' : '2', libelle: 'Excédent ou Déficit de l’exercice', net: excedentOuDeficit, netN1: 0 },
    { ref: 'CD', note: isProjet ? '7' : '17A', libelle: 'Subventions d’investissement et provisions réglementées', net: subventionsInvest, netN1: 0 },
    { ref: 'DA', note: isProjet ? '8' : '17B', libelle: 'Fonds affectés et reportés', net: fondsDedies, netN1: 0 },
    { ref: 'EA', note: isProjet ? '9' : '19/20', libelle: 'Fournisseurs d’exploitation, dettes fiscales & sociales', net: dettesFournisseursEtAutres, netN1: 0 },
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
        { ref: 'RA', note: isProjet ? '12' : '23', libelle: 'Cotisations des membres et adhérents', montant: cotisations, montantN1: 0 },
        { ref: 'RB', note: isProjet ? '11' : '23', libelle: 'Subventions d’exploitation et concours publics', montant: subventionsExploit, montantN1: 0 },
        { ref: 'RC', note: isProjet ? '12' : '23', libelle: 'Dons, legs, libéralités et autres revenus', montant: donsLegs, montantN1: 0 },
        { ref: 'RD', note: isProjet ? '8' : '32', libelle: 'Reprises de provisions, dépréciations et fonds affectés', montant: reprisesFondsDedies, montantN1: 0 },
        { ref: 'RE', note: isProjet ? '17' : '30', libelle: 'Produits financiers et assimilés', montant: produitsFinanciers, montantN1: 0 },
      ],
      emplois: [
        { ref: 'EA', note: isProjet ? '13' : '24', libelle: 'Achats et variations de stocks', montant: achatsFournitures, montantN1: 0 },
        { ref: 'EB', note: isProjet ? '14' : '25/26', libelle: 'Transports et services extérieurs', montant: servicesExterieurs, montantN1: 0 },
        { ref: 'EC', note: isProjet ? '15' : '29', libelle: 'Charges de personnel', montant: chargesPersonnel, montantN1: 0 },
        { ref: 'ED', note: isProjet ? '13' : '28', libelle: 'Autres charges (aides, bourses, appuis bénéficiaires)', montant: aidesBoursesBenevoles, montantN1: 0 },
        { ref: 'EE', note: isProjet ? '16' : '31', libelle: 'Dotations aux amortissements et aux dépréciations', montant: dotationsAmort, montantN1: 0 },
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
  notesReglementaires?: NoteAnnexeItem[]
  comptesBanque?: { banque: string; numero: string }[]
}) {
  const { organisation, regime, normal, smt, notesReglementaires, comptesBanque = [] } = params
  const ref = REFERENTIELS_ONG[params.referentiel || 'OHADA']
  const doc = new jsPDF()
  const fmt = (n: number) => formatMontantEspace(n, ref.devise)
  const num = (n: number) => formatNombreEspace(n)

  // PAGE DE GARDE OFFICIELLE (Adaptée au pays & référentiel)
  const cov = ref.couverture
  const idCfg = ref.identification
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  const entete1 =
    ref.code === 'OHADA' && organisation.pays
      ? `REPUBLIQUE DU ${organisation.pays.toUpperCase()}`
      : cov.enteteLigne1
  doc.text(entete1, 14, 16)
  doc.text(cov.enteteLigne2, 14, 21)
  doc.text(cov.enteteLigne3, 14, 26)
  doc.text(cov.enteteLigne4, 14, 31)

  doc.setFontSize(12)
  doc.text(cov.titreLigne1, 105, 44, { align: 'center' })
  doc.setFontSize(10.5)
  doc.text(cov.titreLigne2, 105, 51, { align: 'center' })

  doc.setLineDashPattern([2, 2], 0)
  doc.line(55, 56, 155, 56)
  doc.setFontSize(11)
  doc.text(`${cov.labelExerciceClos}   31/12/${organisation.exercice_courant}`, 105, 65, { align: 'center' })
  doc.line(55, 70, 155, 70)
  doc.setLineDashPattern([], 0)

  doc.setFontSize(11)
  doc.text(cov.labelDesignation, 105, 83, { align: 'center' })
  doc.line(70, 84.5, 140, 84.5)

  doc.setFontSize(9.5)
  doc.setFont('helvetica', 'bold')
  doc.text(cov.labelDenomination, 14, 98)
  const nomLines = doc.splitTextToSize(organisation.nom || '—', 118)
  doc.text(nomLines[0] || '—', 74, 98)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text(ref.code === 'NG' || ref.code === 'GH' ? '(or full name of authorized representative)' : "(ou nom et prénoms du responsable / de l'entité)", 14, 105)
  doc.setLineDashPattern([0.6, 1.2], 0)
  doc.line(14, 100, 196, 100)

  doc.setFontSize(9.5)
  doc.setFont('helvetica', 'bold')
  doc.text(cov.labelSigle, 14, 117)
  doc.setFont('helvetica', 'normal')
  doc.text(organisation.sigle || '—', 74, 117)
  doc.line(14, 119, 196, 119)

  doc.setFont('helvetica', 'bold')
  doc.text(cov.labelAdresse, 14, 131)
  doc.setFont('helvetica', 'normal')
  const adrLines = doc.splitTextToSize(organisation.adresse || '—', 118)
  doc.text(adrLines.slice(0, 2), 74, 131)
  doc.line(14, 133, 196, 133)

  doc.setFont('helvetica', 'bold')
  doc.text(cov.labelIdFiscal, 14, 145)
  doc.setFont('helvetica', 'normal')
  doc.text(organisation.numero_recepisse || '—', 82, 145)
  doc.line(14, 147, 196, 147)
  doc.line(14, 159, 196, 159)
  doc.setLineDashPattern([], 0)

  const sysLabel =
    ref.code === 'NG' || ref.code === 'GH'
      ? 'FULL DISCLOSURE / ACCRUAL IPSAS'
      : regime === 'normal'
        ? 'SYSTEME NORMAL'
        : 'SYSTEME MINIMAL DE TRESORERIE (SMT)'
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text(sysLabel, 105, 169, { align: 'center' })
  doc.line(70, 170.5, 140, 170.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(cov.labelDocsDeposes, 14, 196)

  // Cadre gauche : Documents déposés
  doc.rect(14, 200, 88, 62)
  const docsDepos =
    ref.code === 'NG' || ref.code === 'GH'
      ? [
        'Entity Identification & Statutory Particulars',
        'Statement of Financial Position',
        'Statement of Financial Performance',
        'Statement of Cash Flows',
        'Notes to the Financial Statements',
      ]
      : regime === 'normal'
        ? [
          "Fiche d'identification et renseignements divers",
          'Bilan',
          ref.code === 'MA' ? 'Compte de Produits et Charges (CPC)' : 'Compte de résultat',
          ref.code === 'MA' ? 'Tableau des Emplois et Ressources (TER)' : 'Tableau des flux de trésorerie',
          ref.code === 'MA' ? 'ETIC (Notes annexes)' : 'Notes annexées',
        ]
        : [
          "Fiche d'identification et renseignements divers",
          'État des Recettes & Dépenses (SMT)',
          'État simplifié des Biens, Créances & Dons',
        ]
  docsDepos.forEach((lbl, idx) => {
    const yRow = 207 + idx * 7
    doc.setFontSize(8.2)
    doc.text(lbl, 17, yRow)
    doc.rect(94, yRow - 3.2, 4, 4)
    doc.setFont('helvetica', 'bold')
    doc.text('X', 94.8, yRow)
    doc.setFont('helvetica', 'normal')
    doc.line(14, yRow + 2, 102, yRow + 2)
  })
  doc.setFontSize(8)
  doc.text(ref.code === 'NG' || ref.code === 'GH' ? 'Number of pages per copy :  ........' : 'Nombre de pages déposées par exemplaire :  ........', 17, 249)
  doc.text(ref.code === 'NG' || ref.code === 'GH' ? 'Number of copies filed :    ........' : "Nombre d'exemplaires déposés :                   ........", 17, 256)

  // Cadre droit : Administration
  doc.rect(108, 200, 88, 62)
  doc.setFontSize(8.5)
  doc.text(cov.labelDateDepot, 152, 206, { align: 'center' })
  doc.line(108, 208, 196, 208)
  doc.line(108, 218, 196, 218)
  doc.text(cov.labelAgentReception, 152, 224, { align: 'center' })
  doc.line(108, 226, 196, 226)
  doc.line(108, 242, 196, 242)
  doc.text(cov.labelSignatureCachet, 152, 248, { align: 'center' })
  doc.line(108, 250, 196, 250)

  // PAGE 1 : FICHE D'IDENTIFICATION ET RENSEIGNEMENTS DIVERS (Adaptée au pays)
  doc.addPage()
  doc.setFontSize(11.5)
  doc.setFont('helvetica', 'bold')
  doc.text(idCfg.titre, 105, 14, { align: 'center' })
  doc.setFont('helvetica', 'normal')

  autoTable(doc, {
    startY: 19,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 1.5 },
    body: [
      [cov.labelDenomination, { content: organisation.nom, colSpan: 3, styles: { fontStyle: 'bold' } }, cov.labelSigle, organisation.sigle || '—'],
      [cov.labelAdresse, { content: organisation.adresse || '—', colSpan: 5 }],
      [cov.labelIdFiscal, organisation.numero_recepisse || '—', cov.labelExerciceClos, `31/12/${organisation.exercice_courant}`, 'Durée (mois) :', '12'],
      ['ZA', 'EXERCICE COMPTABLE :', 'DU :', `01/01/${organisation.exercice_courant}`, 'AU :', `31/12/${organisation.exercice_courant}`],
      ['ZB', "DATE D'ARRETE EFFECTIF DES COMPTES :", { content: `31/12/${organisation.exercice_courant}`, colSpan: 4 }],
      ['ZC', 'EXERCICE PRECEDENT CLOS LE :', `31/12/${organisation.exercice_courant - 1}`, 'DUREE EXERCICE PRECEDENT EN MOIS :', { content: '12', colSpan: 2 }],
      ['ZD', `${idCfg.labelGreffe} : ${organisation.greffe || '—'}`, `${idCfg.labelRegistre} : ${organisation.numero_rccm || organisation.numero_recepisse || '—'}`, { content: `N° Répertoire : ${organisation.numero_repertoire || '—'}`, colSpan: 3 }],
      ['ZE', `${idCfg.labelCaisseSociale} : ${organisation.numero_caisse_sociale || '—'}`, 'Code Importateur : —', { content: `Code activité : ${organisation.code_activite || '—'}`, colSpan: 3 }],
      ['ZF', { content: `Désignation : ${organisation.nom}`, colSpan: 3 }, 'Sigle :', organisation.sigle || '—'],
      ['ZG', `Tél. : ${organisation.telephone || '—'}`, 'Fax : —', `BP : ${organisation.boite_postale || '—'}`, 'Ville :', organisation.ville || organisation.pays],
      ['ZH', { content: `Adresse géographique : ${organisation.adresse || '—'} (${organisation.pays})`, colSpan: 5 }],
      ['ZI', { content: `Activité principale : ${organisation.activite_principale || organisation.type_structure.replace('_', ' ')}`, colSpan: 3 }, '% capac. util. :', '100'],
      ['', 'Personne à contacter :', { content: organisation.personne_contact || organisation.nom, colSpan: 4 }],
      ['', `Professionnel / Cabinet (${idCfg.labelExpertOrdre}) :`, { content: organisation.expert_comptable || 'Service Comptable Interne', colSpan: 4 }],
      ['', 'Commissaires aux comptes / Auditors :', { content: organisation.commissaires_comptes || '—', colSpan: 4 }],
      [
        '',
        { content: `${idCfg.labelCertifie} :  [ ] Non assujettie   [ ] Non   [ ] Oui avec réserves   [ ] Oui sans réserves`, colSpan: 3 },
        { content: `${idCfg.labelApprouveAG} :  [ ] Non   [ ] Oui`, colSpan: 2 },
      ],
    ],
  })

  const yBottomId = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4
  autoTable(doc, {
    startY: yBottomId,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    head: [['Signataire / Authorized Signatory', `${idCfg.labelDomiciliations} : ${idCfg.labelBanque}`, idCfg.labelNumeroCompte]],
    body: [
      [
        `Nom : ${organisation.signataire_nom || 'Direction / Présidence'}\nQualité : ${organisation.signataire_qualite || 'Président(e) / Directeur(trice)'}\nDate de signature : ....................\nSignature :`,
        comptesBanque.length ? comptesBanque.map((b) => b.banque).join('\n') : 'Caisse / Banque principale',
        comptesBanque.length ? comptesBanque.map((b) => b.numero).join('\n') : '—',
      ],
    ],
  })

  if (regime === 'normal' && normal) {
    const drawReglementaireHeader = (titrePage: string) => {
      doc.setFontSize(11)
      doc.text(titrePage, 14, 15)
      doc.setFontSize(8.5)
      doc.text(
        `Entité : ${organisation.nom} (${organisation.sigle || '—'}) | N° ID : ${organisation.numero_recepisse || '—'} | Exercice clos le 31/12/${organisation.exercice_courant} (12 mois) | ${ref.nomCourt} (${ref.devise})`,
        14,
        21
      )
    }

    // PAGE 2 : Bilan (Format officiel REF | LIBELLÉ | NOTE | N (Brut/Amort/Net) | N-1)
    doc.addPage()
    drawReglementaireHeader(`PAGE 2 — ${ref.titreBilan}`)
    autoTable(doc, {
      startY: 26,
      head: [
        [
          'RÉF',
          ref.code === 'NG' || ref.code === 'GH' ? 'ASSETS' : 'ACTIF',
          'NOTE',
          `Brut (${ref.devise})`,
          'Amort. & Dépr.',
          `Net N (${ref.devise})`,
          'Net N-1',
        ],
      ],
      body: [
        ...normal.bilan.actif.map((r) => [r.ref, r.libelle, r.note, num(r.brut), num(r.amort), fmt(r.net), num(r.netN1)]),
        ['', 'TOTAL ACTIF NET', '', '', '', fmt(normal.bilan.totalActifNet), '0'],
      ],
      styles: { fontSize: 8.5 },
      columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    })
    const yAfterActif = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
    autoTable(doc, {
      startY: yAfterActif,
      head: [
        [
          'RÉF',
          ref.code === 'NG' || ref.code === 'GH' ? 'NET ASSETS & LIABILITIES' : 'PASSIF',
          'NOTE',
          `Exercice N (${ref.devise})`,
          'Exercice N-1',
        ],
      ],
      body: [
        ...normal.bilan.passif.map((r) => [r.ref, r.libelle, r.note, fmt(r.net), num(r.netN1)]),
        ['', 'TOTAL PASSIF NET', '', fmt(normal.bilan.totalPassifNet), '0'],
      ],
      styles: { fontSize: 8.5 },
      columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
    })

    // PAGE 3 : Compte de Résultat / CPC / Statement of Activities
    doc.addPage()
    drawReglementaireHeader(`PAGE 3 — ${ref.titreResultat}`)
    if (ref.code === 'NG') {
      // Nigeria Fund Accounting columns: Unrestricted | Restricted | Total N | Total N-1
      autoTable(doc, {
        startY: 26,
        head: [['REF', 'DESCRIPTION', 'NOTE', 'Unrestricted', 'Restricted', `Total N (${ref.devise})`, 'Total N-1']],
        body: [
          ...normal.compteResultat.ressources.map((r) => [
            r.ref,
            r.libelle,
            r.note,
            r.ref === 'RA' || r.ref === 'RE' ? fmt(r.montant) : '0',
            r.ref === 'RB' || r.ref === 'RC' || r.ref === 'RD' ? fmt(r.montant) : '0',
            fmt(r.montant),
            num(r.montantN1),
          ]),
          ['', ref.labelRessources, '', '', '', fmt(normal.compteResultat.totalRessources), '0'],
          ...normal.compteResultat.emplois.map((e) => [
            e.ref,
            e.libelle,
            e.note,
            e.ref === 'EB' || e.ref === 'EC' ? fmt(e.montant) : '0',
            e.ref === 'EA' || e.ref === 'ED' || e.ref === 'EE' ? fmt(e.montant) : '0',
            fmt(e.montant),
            num(e.montantN1),
          ]),
          ['', ref.labelEmplois, '', '', '', fmt(normal.compteResultat.totalEmplois), '0'],
          ['', ref.labelResultat, '29', '', '', fmt(normal.compteResultat.excedentOuDeficit), '0'],
        ],
        styles: { fontSize: 8 },
        columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
      })
    } else {
      autoTable(doc, {
        startY: 26,
        head: [['RÉF', 'LIBELLÉS', 'NOTE', `Exercice N (${ref.devise})`, 'Exercice N-1']],
        body: [
          ...normal.compteResultat.ressources.map((r) => [r.ref, r.libelle, r.note, fmt(r.montant), num(r.montantN1)]),
          ['', ref.labelRessources, '', fmt(normal.compteResultat.totalRessources), '0'],
          ...normal.compteResultat.emplois.map((e) => [e.ref, e.libelle, e.note, fmt(e.montant), num(e.montantN1)]),
          ['', ref.labelEmplois, '', fmt(normal.compteResultat.totalEmplois), '0'],
          ['', ref.labelResultat, '29', fmt(normal.compteResultat.excedentOuDeficit), '0'],
        ],
        styles: { fontSize: 8.5 },
        columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
      })
    }

    // PAGE 4 : Flux de Trésorerie (REF | LIBELLÉS | NOTE | N | N-1) + Budget vs Actual IPSAS 24 pour Ghana
    doc.addPage()
    drawReglementaireHeader(`PAGE 4 — ${ref.titreFlux}`)
    autoTable(doc, {
      startY: 26,
      head: [['RÉF', 'LIBELLÉS DES FLUX DE TRÉSORERIE', 'NOTE', `Exercice N (${ref.devise})`, 'Exercice N-1']],
      body: [
        ['ZA', 'Trésorerie nette au 1er janvier (Ouverture)', '8', fmt(normal.fluxTresorerie.tresorerieOuverture), '0'],
        ['FA', 'Flux de trésorerie liés aux activités opérationnelles', '17-26', fmt(normal.fluxTresorerie.fluxOperationnels), '0'],
        ['FB', 'Flux de trésorerie liés aux activités d’investissement', '3A', fmt(normal.fluxTresorerie.fluxInvestissement), '0'],
        ['FC', 'Flux de trésorerie liés aux activités de financement', '10-14', fmt(normal.fluxTresorerie.fluxFinancement), '0'],
        ['FD', 'Variation de trésorerie nette de la période', '', fmt(normal.fluxTresorerie.variationTresorerie), '0'],
        ['ZG', 'Trésorerie nette au 31 décembre (Clôture)', '8', fmt(normal.fluxTresorerie.tresorerieCloture), '0'],
      ],
      styles: { fontSize: 8.5 },
      columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
    })
    if (ref.code === 'GH') {
      const yIpsas = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
      autoTable(doc, {
        startY: yIpsas,
        head: [['IPSAS 24 — Project', 'Approved Budget', 'Actual Amounts', 'Variance', 'Exec. %']],
        body: normal.notesAnnexes.suiviBudgetaire.map((b) => [
          `${b.code} — ${b.projet}`,
          fmt(b.prevu),
          fmt(b.decaisse),
          fmt(b.disponible),
          `${b.taux}%`,
        ]),
        styles: { fontSize: 8 },
      })
    }

    // PAGE 5 : Notes Annexes Complètes (1 à 24 Projets ou 1 à 35 Associations/Ordres)
    doc.addPage()
    doc.setFontSize(12)
    if (notesReglementaires && notesReglementaires.length > 0) {
      doc.text(`PAGE 5 — ${ref.titreAnnexe} (${notesReglementaires.length} notes)`, 14, 18)
      let cursorY = 24
      for (const note of notesReglementaires) {
        if (cursorY > 255) {
          doc.addPage()
          cursorY = 18
        }
        autoTable(doc, {
          startY: cursorY,
          head: [[`${note.code} — ${note.titre}`]],
          body: [[note.commentaire]],
          styles: { fontSize: 8.5 },
        })
        cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3
        if (note.colonnes && note.lignes && note.lignes.length > 0) {
          autoTable(doc, {
            startY: cursorY,
            head: [note.colonnes],
            body: note.lignes,
            styles: { fontSize: 8 },
          })
          cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5
        }
      }
    } else {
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
      const yBud = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
      autoTable(doc, {
        startY: yBud,
        head: [['Note 8 — Projet', 'Budget prévu', 'Décaissé', 'Disponible', 'Taux']],
        body: normal.notesAnnexes.suiviBudgetaire.map((b) => [`${b.code} — ${b.projet}`, fmt(b.prevu), fmt(b.decaisse), fmt(b.disponible), `${b.taux}%`]),
      })
    }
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
