'use client'

import { useState } from 'react'
import { Download, Pencil, Plus, Printer, Trash2 } from 'lucide-react'
import type { DAssongDatabase, Donateur, DotationDon, EcritureComptable, Investissement, LigneBilanOuverture, MouvementTresorerie } from '@/lib/types'
import { calculerBalanceGenerale, calculerSycebnlNormal, calculerSycebnlSmt, exporterLiasseSycebnlPDF, type RegimeSycebnl } from '@/lib/sycebnl'
import { inferReferentielFromPays, LISTE_REFERENTIELS_ONG, REFERENTIELS_ONG, type ReferentielOngCode } from '@/lib/referentiels-ong'
import { exporterRapportTresoreriePDF } from '@/lib/reports-pdf'
import { imprimerBalanceGeneralePDF, imprimerBilanOuverturePDF, imprimerJournalComptablePDF, imprimerJournalTresoreriePDF, imprimerListeInvestissementsPDF } from '@/lib/documents-pdf'
import { genererNotesAnnexesReglementaires, type ModeNotesAnnexes } from '@/lib/notes-annexes-sycebnl'
import { getReferentielsListes } from '@/lib/local-db'
import { formatMontantEspace } from '@/lib/format'

export function FinanceSycebnlView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'tresorerie' | 'comptabilite' | 'sycebnl' | 'investissements' | 'dons' | 'donateurs'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const listes = getReferentielsListes(db)
  const [regimeVue, setRegimeVue] = useState<RegimeSycebnl>(db.organisation.regime_sycebnl)
  const [refPays, setRefPays] = useState<ReferentielOngCode>(
    db.organisation.referentiel_code || inferReferentielFromPays(db.organisation.pays)
  )
  const [pageLiasse, setPageLiasse] = useState<'all' | 'p0' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5'>('all')
  const [modeNotes, setModeNotes] = useState<ModeNotesAnnexes>(
    db.organisation.type_structure === 'projet_developpement' ? 'projet' : 'association_ordre'
  )
  const [inclureNotesVides, setInclureNotesVides] = useState(false)

  // Trésorerie form
  const [editMvId, setEditMvId] = useState<string | null>(null)
  const [mvCompte, setMvCompte] = useState(db.comptes_tresorerie[0]?.id || '')
  const [mvType, setMvType] = useState<'encaissement' | 'decaissement'>('encaissement')
  const [mvCat, setMvCat] = useState('Subvention / Don')
  const [mvLibelle, setMvLibelle] = useState('')
  const [mvMontant, setMvMontant] = useState('')
  const [mvMode, setMvMode] = useState<MouvementTresorerie['mode_paiement']>('virement')

  // Comptabilité form
  const [ecJournal, setEcJournal] = useState<EcritureComptable['journal']>('OD')
  const [ecCompte, setEcCompte] = useState('601')
  const [ecLibCompte, setEcLibCompte] = useState('Achats fournitures')
  const [ecLibelle, setEcLibelle] = useState('')
  const [ecDebit, setEcDebit] = useState('')
  const [ecCredit, setEcCredit] = useState('')

  // Filtres Journal de trésorerie
  const [fMvCompte, setFMvCompte] = useState('ALL')
  const [fMvType, setFMvType] = useState<'ALL' | 'encaissement' | 'decaissement'>('ALL')
  const [fMvMode, setFMvMode] = useState('ALL')
  const [fMvDebut, setFMvDebut] = useState('')
  const [fMvFin, setFMvFin] = useState('')
  const [fMvQ, setFMvQ] = useState('')

  // Filtres Journal comptable & sous-onglets
  const [comptaTab, setComptaTab] = useState<'journaux' | 'bilan_ouverture' | 'balance'>('journaux')
  const [fEcJournal, setFEcJournal] = useState('ALL')
  const [fEcDebut, setFEcDebut] = useState('')
  const [fEcFin, setFEcFin] = useState('')
  const [fEcQ, setFEcQ] = useState('')

  // Bilan d'ouverture form
  const [editBoId, setEditBoId] = useState<string | null>(null)
  const [boCote, setBoCote] = useState<'actif' | 'passif'>('actif')
  const [boCompte, setBoCompte] = useState('')
  const [boLibelle, setBoLibelle] = useState('')
  const [boBrut, setBoBrut] = useState('')
  const [boAmort, setBoAmort] = useState('')

  // Filtres Balance des comptes
  const [fBalClasse, setFBalClasse] = useState('ALL')
  const [fBalQ, setFBalQ] = useState('')

  // Investissements form
  const [editInvId, setEditInvId] = useState<string | null>(null)
  const [invCode, setInvCode] = useState('')
  const [invDes, setInvDes] = useState('')
  const [invCat, setInvCat] = useState<Investissement['categorie']>('equipement_projet')
  const [invVal, setInvVal] = useState('')
  const [invDuree, setInvDuree] = useState('5')
  const [invProjet, setInvProjet] = useState(db.projets[0]?.id || '')
  const [invBenef, setInvBenef] = useState('')

  // Dons & Dotations form
  const [editDonId, setEditDonId] = useState<string | null>(null)
  const [donType, setDonType] = useState<DotationDon['type_apport']>('don_numeraire')
  const [donateur, setDonateur] = useState('')
  const [donVal, setDonVal] = useState('')
  const [donDesc, setDonDesc] = useState('')
  const [donProjet, setDonProjet] = useState(db.projets[0]?.id || '')
  const [donBenef, setDonBenef] = useState('')

  // Registre Donateurs form
  const [regNom, setRegNom] = useState('')
  const [regType, setRegType] = useState<Donateur['type_donateur']>('particulier')
  const [regPays, setRegPays] = useState('Sénégal')
  const [regTel, setRegTel] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regNotes, setRegNotes] = useState('')

  const addDonateur = (e: React.FormEvent) => {
    e.preventDefault()
    if (!regNom.trim()) return
    const item: Donateur = {
      id: `donat-${Date.now()}`,
      code: `DON-${String(db.donateurs.length + 1).padStart(3, '0')}`,
      nom: regNom.trim(),
      type_donateur: regType,
      pays: regPays.trim() || 'Sénégal',
      telephone: regTel.trim(),
      email: regEmail.trim(),
      adresse: '',
      notes: regNotes.trim(),
    }
    onUpdate({ ...db, donateurs: [item, ...db.donateurs] }, 'CREATION', 'donateur', `${item.code} — ${item.nom}`)
    setRegNom(''); setRegTel(''); setRegEmail(''); setRegNotes('')
  }

  const addMouvement = (e: React.FormEvent) => {
    e.preventDefault()
    const montant = Number(mvMontant || 0)
    if (!mvLibelle.trim() || montant <= 0) return
    if (editMvId) {
      const old = db.mouvements_tresorerie.find((m) => m.id === editMvId)
      if (old) {
        const oldDelta = old.type_mouvement === 'encaissement' ? -old.montant : old.montant
        const newDelta = mvType === 'encaissement' ? montant : -montant
        const nextComptes = db.comptes_tresorerie.map((c) => {
          const adj = (c.id === old.compte_id ? oldDelta : 0) + (c.id === mvCompte ? newDelta : 0)
          return adj !== 0 ? { ...c, solde_actuel: c.solde_actuel + adj } : c
        })
        const nextMvs = db.mouvements_tresorerie.map((m) =>
          m.id === editMvId
            ? { ...m, compte_id: mvCompte, type_mouvement: mvType, categorie: mvCat, libelle: mvLibelle.trim(), mode_paiement: mvMode, montant }
            : m
        )
        onUpdate(
          { ...db, comptes_tresorerie: nextComptes, mouvements_tresorerie: nextMvs },
          'MODIFICATION',
          'mouvement_tresorerie',
          `${mvLibelle.trim()} (${fmt(montant)})`
        )
      }
      setEditMvId(null); setMvLibelle(''); setMvMontant('')
      return
    }
    const item: MouvementTresorerie = {
      id: `mv-${Date.now()}`,
      compte_id: mvCompte,
      projet_id: db.projets[0]?.id || '',
      date_operation: new Date().toISOString().slice(0, 10),
      type_mouvement: mvType,
      categorie: mvCat,
      libelle: mvLibelle.trim(),
      reference_piece: `OP-${Date.now().toString().slice(-4)}`,
      mode_paiement: mvMode,
      montant,
    }
    const nextComptes = db.comptes_tresorerie.map((c) =>
      c.id === mvCompte
        ? { ...c, solde_actuel: c.solde_actuel + (mvType === 'encaissement' ? montant : -montant) }
        : c
    )
    onUpdate(
      { ...db, comptes_tresorerie: nextComptes, mouvements_tresorerie: [item, ...db.mouvements_tresorerie] },
      'TRESORERIE',
      mvType,
      `${item.libelle} (${fmt(montant)})`
    )
    setMvLibelle(''); setMvMontant('')
  }

  const addEcriture = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ecLibelle.trim()) return
    const item: EcritureComptable = {
      id: `ec-${Date.now()}`,
      exercice: db.organisation.exercice_courant,
      date_ecriture: new Date().toISOString().slice(0, 10),
      journal: ecJournal,
      numero_piece: `PC-${Date.now().toString().slice(-4)}`,
      compte_sycebnl: ecCompte.trim(),
      libelle_compte: ecLibCompte.trim(),
      libelle_ecriture: ecLibelle.trim(),
      debit: Number(ecDebit || 0),
      credit: Number(ecCredit || 0),
    }
    onUpdate({ ...db, ecritures_comptables: [item, ...db.ecritures_comptables] }, 'ECRITURE', 'comptabilite', `${item.compte_sycebnl} — ${item.libelle_ecriture}`)
    setEcLibelle(''); setEcDebit(''); setEcCredit('')
  }

  const addInvestissement = (e: React.FormEvent) => {
    e.preventDefault()
    if (!invDes.trim()) return
    if (editInvId) {
      const next = db.investissements.map((i) =>
        i.id === editInvId
          ? {
            ...i,
            projet_id: invProjet || i.projet_id,
            beneficiaire_id: invBenef || undefined,
            code_immo: invCode.trim() || i.code_immo,
            designation: invDes.trim(),
            categorie: invCat,
            valeur_origine: Number(invVal || 0),
            duree_amortissement_ans: Number(invDuree || 5),
          }
          : i
      )
      onUpdate({ ...db, investissements: next }, 'MODIFICATION', 'investissement', invDes.trim())
      setEditInvId(null); setInvCode(''); setInvDes(''); setInvVal(''); setInvBenef('')
      return
    }
    const item: Investissement = {
      id: `inv-${Date.now()}`,
      projet_id: invProjet || db.projets[0]?.id || '',
      beneficiaire_id: invBenef || undefined,
      code_immo: invCode.trim() || `IMM-${db.investissements.length + 1}`,
      designation: invDes.trim(),
      categorie: invCat,
      date_acquisition: new Date().toISOString().slice(0, 10),
      valeur_origine: Number(invVal || 0),
      duree_amortissement_ans: Number(invDuree || 5),
      amortissement_cumule: 0,
      financement: 'Subvention / Fonds propres',
      localisation: 'Siège / Terrain',
      etat: 'neuf',
    }
    onUpdate({ ...db, investissements: [item, ...db.investissements] }, 'CREATION', 'investissement', item.designation)
    setInvCode(''); setInvDes(''); setInvVal('')
  }

  const addDon = (e: React.FormEvent) => {
    e.preventDefault()
    if (!donateur.trim()) return
    if (editDonId) {
      const next = db.dotations_dons.map((d) =>
        d.id === editDonId
          ? {
            ...d,
            projet_id: donProjet || d.projet_id,
            beneficiaire_id: donBenef || undefined,
            type_apport: donType,
            donateur: donateur.trim(),
            valeur_estimee: Number(donVal || 0),
            description: donDesc.trim(),
          }
          : d
      )
      onUpdate({ ...db, dotations_dons: next }, 'MODIFICATION', 'dotation_don', `${donateur.trim()} (${fmt(Number(donVal || 0))})`)
      setEditDonId(null); setDonateur(''); setDonVal(''); setDonDesc(''); setDonBenef('')
      return
    }
    const item: DotationDon = {
      id: `don-${Date.now()}`,
      projet_id: donProjet || db.projets[0]?.id || '',
      beneficiaire_id: donBenef || undefined,
      type_apport: donType,
      donateur: donateur.trim(),
      date_reception: new Date().toISOString().slice(0, 10),
      valeur_estimee: Number(donVal || 0),
      description: donDesc.trim(),
      affectation: 'Fonds associatifs / Projet',
      recu_fiscal_numero: `RF-${db.organisation.exercice_courant}-${String(db.dotations_dons.length + 1).padStart(3, '0')}`,
    }
    onUpdate({ ...db, dotations_dons: [item, ...db.dotations_dons] }, 'CREATION', 'dotation_don', `${item.donateur} (${fmt(item.valeur_estimee)})`)
    setDonateur(''); setDonVal(''); setDonDesc('')
  }

  if (mode === 'tresorerie') {
    const soldeTotal = db.comptes_tresorerie.reduce((s, c) => s + c.solde_actuel, 0)
    const mouvementsFiltres = db.mouvements_tresorerie.filter((m) => {
      if (fMvCompte !== 'ALL' && m.compte_id !== fMvCompte) return false
      if (fMvType !== 'ALL' && m.type_mouvement !== fMvType) return false
      if (fMvMode !== 'ALL' && m.mode_paiement !== fMvMode) return false
      if (fMvDebut && m.date_operation < fMvDebut) return false
      if (fMvFin && m.date_operation > fMvFin) return false
      if (fMvQ.trim()) {
        const q = fMvQ.trim().toLowerCase()
        if (!`${m.libelle} ${m.categorie} ${m.reference_piece}`.toLowerCase().includes(q)) return false
      }
      return true
    })
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Trésorerie & Rapports</h1>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => imprimerJournalTresoreriePDF(db, mouvementsFiltres)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm font-medium hover:bg-sidebar"
            >
              <Printer className="h-4 w-4" /> Imprimer journal (PDF)
            </button>
            <button
              onClick={() => exporterRapportTresoreriePDF(db)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Download className="h-4 w-4" /> Rapport de Trésorerie (PDF)
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {db.comptes_tresorerie.map((c) => (
            <div key={c.id} className="rounded-xl border border-surface-border bg-surface p-4">
              <div className="text-xs font-mono text-foreground-muted">{c.code} · {c.type_compte.toUpperCase()}</div>
              <div className="mt-1 font-semibold">{c.intitule}</div>
              <div className="mt-2 text-xl font-bold text-primary">{fmt(c.solde_actuel)}</div>
            </div>
          ))}
          <div className="rounded-xl border border-primary/30 bg-accent-clair/40 p-4">
            <div className="text-xs font-semibold uppercase text-primary">Total Trésorerie Consolidée</div>
            <div className="mt-3 text-2xl font-bold text-primary">{fmt(soldeTotal)}</div>
          </div>
        </div>

        <form onSubmit={addMouvement} className="rounded-xl border border-surface-border bg-surface p-4">
          <h2 className="mb-3 font-semibold">Nouveau Mouvement de Trésorerie</h2>
          <div className="grid gap-3 sm:grid-cols-6">
            <select value={mvCompte} onChange={(e) => setMvCompte(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {db.comptes_tresorerie.map((c) => <option key={c.id} value={c.id}>{c.intitule}</option>)}
            </select>
            <select value={mvType} onChange={(e) => setMvType(e.target.value as 'encaissement' | 'decaissement')} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="encaissement">Encaissement (+)</option>
              <option value="decaissement">Décaissement (-)</option>
            </select>
            <input value={mvCat} onChange={(e) => setMvCat(e.target.value)} placeholder="Catégorie" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={mvLibelle} onChange={(e) => setMvLibelle(e.target.value)} placeholder="Libellé *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={mvMode} onChange={(e) => setMvMode(e.target.value as MouvementTresorerie['mode_paiement'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="virement">Virement</option>
              <option value="especes">Espèces</option>
              <option value="cheque">Chèque</option>
              <option value="wave">Wave</option>
              <option value="orange_money">Orange Money</option>
            </select>
            <input type="number" value={mvMontant} onChange={(e) => setMvMontant(e.target.value)} placeholder="Montant (FCFA) *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                <Plus className="h-4 w-4" /> {editMvId ? 'Modifier' : 'Enregistrer'}
              </button>
              {editMvId && (
                <button
                  type="button"
                  onClick={() => { setEditMvId(null); setMvLibelle(''); setMvMontant('') }}
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm hover:bg-sidebar"
                >
                  Annuler
                </button>
              )}
            </div>
          </div>
        </form>

        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Filtres du Journal de Trésorerie ({mouvementsFiltres.length} / {db.mouvements_tresorerie.length})</h2>
            <button
              type="button"
              onClick={() => { setFMvCompte('ALL'); setFMvType('ALL'); setFMvMode('ALL'); setFMvDebut(''); setFMvFin(''); setFMvQ('') }}
              className="text-xs font-medium text-primary hover:underline"
            >
              Réinitialiser les filtres
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-6">
            <select value={fMvCompte} onChange={(e) => setFMvCompte(e.target.value)} className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs">
              <option value="ALL">Tous les comptes</option>
              {db.comptes_tresorerie.map((c) => <option key={c.id} value={c.id}>{c.intitule}</option>)}
            </select>
            <select value={fMvType} onChange={(e) => setFMvType(e.target.value as 'ALL' | 'encaissement' | 'decaissement')} className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs">
              <option value="ALL">Tous types</option>
              <option value="encaissement">Encaissements</option>
              <option value="decaissement">Décaissements</option>
            </select>
            <select value={fMvMode} onChange={(e) => setFMvMode(e.target.value)} className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs">
              <option value="ALL">Tous modes</option>
              <option value="virement">Virement</option>
              <option value="especes">Espèces</option>
              <option value="cheque">Chèque</option>
              <option value="wave">Wave</option>
              <option value="orange_money">Orange Money</option>
            </select>
            <input type="date" value={fMvDebut} onChange={(e) => setFMvDebut(e.target.value)} title="Date début" className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
            <input type="date" value={fMvFin} onChange={(e) => setFMvFin(e.target.value)} title="Date fin" className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
            <input value={fMvQ} onChange={(e) => setFMvQ(e.target.value)} placeholder="Rechercher libellé, réf..." className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3">Libellé</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3 text-right">Montant</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {mouvementsFiltres.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3">{m.date_operation}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${m.type_mouvement === 'encaissement' ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'}`}>
                      {m.type_mouvement}
                    </span>
                  </td>
                  <td className="px-4 py-3">{m.categorie}</td>
                  <td className="px-4 py-3 font-medium">{m.libelle}</td>
                  <td className="px-4 py-3">{m.mode_paiement}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${m.type_mouvement === 'encaissement' ? 'text-success' : 'text-danger'}`}>
                    {m.type_mouvement === 'encaissement' ? '+' : '-'}{fmt(m.montant)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditMvId(m.id)
                        setMvCompte(m.compte_id)
                        setMvType(m.type_mouvement)
                        setMvCat(m.categorie)
                        setMvMode(m.mode_paiement)
                        setMvLibelle(m.libelle)
                        setMvMontant(String(m.montant))
                      }}
                      title="Modifier"
                      className="text-primary hover:opacity-80"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  if (mode === 'comptabilite') {
    const ecrituresFiltrees = db.ecritures_comptables.filter((e) => {
      if (fEcJournal !== 'ALL' && e.journal !== fEcJournal) return false
      if (fEcDebut && e.date_ecriture < fEcDebut) return false
      if (fEcFin && e.date_ecriture > fEcFin) return false
      if (fEcQ.trim()) {
        const q = fEcQ.trim().toLowerCase()
        if (!`${e.compte_sycebnl} ${e.libelle_compte} ${e.libelle_ecriture} ${e.numero_piece}`.toLowerCase().includes(q)) return false
      }
      return true
    })

    const bilanOuv = db.bilan_ouverture || []
    const boActifs = bilanOuv.filter((l) => l.cote === 'actif')
    const boPassifs = bilanOuv.filter((l) => l.cote === 'passif')
    const totalBoActif = boActifs.reduce((s, l) => s + l.montant_net, 0)
    const totalBoPassif = boPassifs.reduce((s, l) => s + l.montant_net, 0)

    const saveBoLigne = (e: React.FormEvent) => {
      e.preventDefault()
      if (!boCompte.trim() || !boLibelle.trim()) return
      const brut = Number(boBrut || 0)
      const amort = boCote === 'actif' ? Number(boAmort || 0) : 0
      const net = Math.max(0, brut - amort)
      if (editBoId) {
        const next = bilanOuv.map((l) =>
          l.id === editBoId
            ? { ...l, cote: boCote, compte: boCompte.trim(), libelle: boLibelle.trim(), montant_brut: brut, amort_provision: amort, montant_net: net }
            : l
        )
        onUpdate({ ...db, bilan_ouverture: next }, 'MODIFICATION', 'bilan_ouverture', `${boCompte.trim()} — ${boLibelle.trim()}`)
        setEditBoId(null)
      } else {
        const item: LigneBilanOuverture = {
          id: `bo-${Date.now()}`,
          cote: boCote,
          compte: boCompte.trim(),
          libelle: boLibelle.trim(),
          montant_brut: brut,
          amort_provision: amort,
          montant_net: net,
        }
        onUpdate({ ...db, bilan_ouverture: [...bilanOuv, item] }, 'CREATION', 'bilan_ouverture', `${item.compte} — ${item.libelle}`)
      }
      setBoCompte(''); setBoLibelle(''); setBoBrut(''); setBoAmort('')
    }

    const genererAN = () => {
      if (bilanOuv.length === 0) return
      const dateOuv = `${db.organisation.exercice_courant}-01-01`
      const anEntries: EcritureComptable[] = bilanOuv.map((l, idx) => ({
        id: `an-${Date.now()}-${idx}`,
        exercice: db.organisation.exercice_courant,
        date_ecriture: dateOuv,
        journal: 'AN',
        numero_piece: `AN-${db.organisation.exercice_courant}-${idx + 1}`,
        compte_sycebnl: l.compte,
        libelle_compte: l.libelle,
        libelle_ecriture: `Report à nouveau (${l.cote.toUpperCase()}) — ${l.libelle}`,
        debit: l.cote === 'actif' ? l.montant_net : 0,
        credit: l.cote === 'passif' ? l.montant_net : 0,
      }))
      const sansAn = db.ecritures_comptables.filter((e) => e.journal !== 'AN')
      onUpdate({ ...db, ecritures_comptables: [...anEntries, ...sansAn] }, 'GENERATION', 'a_nouveaux', `${anEntries.length} écritures AN générées`)
    }

    const balance = calculerBalanceGenerale(db.ecritures_comptables, bilanOuv)
    const balLignesFiltrees = balance.lignes.filter((r) => {
      if (fBalClasse !== 'ALL' && !r.compte.startsWith(fBalClasse)) return false
      if (fBalQ.trim()) {
        const q = fBalQ.trim().toLowerCase()
        if (!`${r.compte} ${r.libelle}`.toLowerCase().includes(q)) return false
      }
      return true
    })

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Comptabilité SYCEBNL — Journaux, Ouverture & Balance</h1>
          <div className="inline-flex rounded-lg border border-surface-border bg-surface p-1 text-xs font-semibold">
            {[
              { id: 'journaux', label: 'Journaux & Écritures' },
              { id: 'bilan_ouverture', label: 'Bilan d’Ouverture' },
              { id: 'balance', label: 'Balance des Comptes' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setComptaTab(t.id as typeof comptaTab)}
                className={`rounded-md px-3 py-1.5 ${comptaTab === t.id ? 'bg-primary text-primary-foreground' : 'text-foreground-muted'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {comptaTab === 'journaux' && (
          <>
            <div className="flex justify-end">
              <button
                onClick={() => imprimerJournalComptablePDF(db, ecrituresFiltrees)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
              >
                <Printer className="h-4 w-4" /> Imprimer journal comptable (PDF)
              </button>
            </div>
            <form onSubmit={addEcriture} className="rounded-xl border border-surface-border bg-surface p-4">
              <div className="grid gap-3 sm:grid-cols-6">
                <select value={ecJournal} onChange={(e) => setEcJournal(e.target.value as EcritureComptable['journal'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                  <option value="BQ">BQ — Banque</option>
                  <option value="CA">CA — Caisse</option>
                  <option value="AC">AC — Achats</option>
                  <option value="VT">VT — Ressources/Dons</option>
                  <option value="OD">OD — Opérations Diverses</option>
                  <option value="AN">AN — À-Nouveaux</option>
                </select>
                <input value={ecCompte} onChange={(e) => setEcCompte(e.target.value)} placeholder="Compte (ex: 711, 601)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
                <input value={ecLibCompte} onChange={(e) => setEcLibCompte(e.target.value)} placeholder="Libellé compte" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
                <input value={ecLibelle} onChange={(e) => setEcLibelle(e.target.value)} placeholder="Libellé écriture *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
                <input type="number" value={ecDebit} onChange={(e) => setEcDebit(e.target.value)} placeholder="Débit" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
                <input type="number" value={ecCredit} onChange={(e) => setEcCredit(e.target.value)} placeholder="Crédit" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
                <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                  <Plus className="h-4 w-4" /> Passer l’écriture
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-surface-border bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Filtres du Journal Comptable ({ecrituresFiltrees.length} / {db.ecritures_comptables.length})</h2>
                <button
                  type="button"
                  onClick={() => { setFEcJournal('ALL'); setFEcDebut(''); setFEcFin(''); setFEcQ('') }}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Réinitialiser les filtres
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <select value={fEcJournal} onChange={(e) => setFEcJournal(e.target.value)} className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs">
                  <option value="ALL">Tous les journaux</option>
                  <option value="BQ">BQ — Banque</option>
                  <option value="CA">CA — Caisse</option>
                  <option value="AC">AC — Achats</option>
                  <option value="VT">VT — Ressources/Dons</option>
                  <option value="OD">OD — Opérations Diverses</option>
                  <option value="AN">AN — À-Nouveaux</option>
                </select>
                <input type="date" value={fEcDebut} onChange={(e) => setFEcDebut(e.target.value)} title="Date début" className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
                <input type="date" value={fEcFin} onChange={(e) => setFEcFin(e.target.value)} title="Date fin" className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
                <input value={fEcQ} onChange={(e) => setFEcQ(e.target.value)} placeholder="Compte, libellé, pièce..." className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Journal</th>
                    <th className="px-4 py-3">Compte</th>
                    <th className="px-4 py-3">Libellé</th>
                    <th className="px-4 py-3 text-right">Débit</th>
                    <th className="px-4 py-3 text-right">Crédit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {ecrituresFiltrees.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3">{e.date_ecriture}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-primary">{e.journal}</td>
                      <td className="px-4 py-3 font-mono">{e.compte_sycebnl} · {e.libelle_compte}</td>
                      <td className="px-4 py-3">{e.libelle_ecriture}</td>
                      <td className="px-4 py-3 text-right">{e.debit ? fmt(e.debit) : '—'}</td>
                      <td className="px-4 py-3 text-right">{e.credit ? fmt(e.credit) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {comptaTab === 'bilan_ouverture' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-lg bg-accent-clair px-3 py-1.5 font-semibold text-primary">Actif d’ouverture : {fmt(totalBoActif)}</span>
                <span className="rounded-lg bg-accent-clair px-3 py-1.5 font-semibold text-primary">Passif d’ouverture : {fmt(totalBoPassif)}</span>
                <span className={`rounded-lg px-3 py-1.5 font-semibold ${Math.abs(totalBoActif - totalBoPassif) < 1 ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'}`}>
                  {Math.abs(totalBoActif - totalBoPassif) < 1 ? 'Équilibré (Actif = Passif)' : `Écart : ${fmt(totalBoActif - totalBoPassif)}`}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={genererAN}
                  className="rounded-lg border border-primary bg-surface px-4 py-2 text-xs font-semibold text-primary hover:bg-accent-clair/30"
                >
                  Générer écritures À-Nouveaux (AN)
                </button>
                <button
                  type="button"
                  onClick={() => imprimerBilanOuverturePDF(db, bilanOuv)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <Printer className="h-4 w-4" /> Imprimer Bilan d’ouverture (PDF)
                </button>
              </div>
            </div>

            <form onSubmit={saveBoLigne} className="rounded-xl border border-surface-border bg-surface p-4">
              <div className="grid gap-3 sm:grid-cols-6">
                <select value={boCote} onChange={(e) => setBoCote(e.target.value as 'actif' | 'passif')} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                  <option value="actif">ACTIF</option>
                  <option value="passif">PASSIF</option>
                </select>
                <input value={boCompte} onChange={(e) => setBoCompte(e.target.value)} placeholder="Compte (ex: 244, 101) *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
                <input value={boLibelle} onChange={(e) => setBoLibelle(e.target.value)} placeholder="Libellé du poste *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
                <input type="number" value={boBrut} onChange={(e) => setBoBrut(e.target.value)} placeholder="Montant brut *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
                <input type="number" value={boAmort} onChange={(e) => setBoAmort(e.target.value)} placeholder="Amort./Prov." disabled={boCote === 'passif'} className="rounded-lg border border-surface-border px-3 py-2 text-sm disabled:opacity-50" />
                <div className="flex gap-2 sm:col-span-2">
                  <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                    <Plus className="h-4 w-4" /> {editBoId ? 'Modifier poste' : 'Ajouter au bilan d’ouverture'}
                  </button>
                  {editBoId && (
                    <button type="button" onClick={() => { setEditBoId(null); setBoCompte(''); setBoLibelle(''); setBoBrut(''); setBoAmort('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                      Annuler
                    </button>
                  )}
                </div>
              </div>
            </form>

            <div className="grid gap-6 lg:grid-cols-2">
              {[
                { titre: 'ACTIF D’OUVERTURE', rows: boActifs, total: totalBoActif },
                { titre: 'PASSIF D’OUVERTURE', rows: boPassifs, total: totalBoPassif },
              ].map((side) => (
                <div key={side.titre} className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
                  <div className="border-b border-surface-border bg-sidebar px-4 py-2.5 text-xs font-bold uppercase text-primary">{side.titre}</div>
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-surface-border text-xs uppercase text-foreground-muted">
                      <tr>
                        <th className="px-4 py-2">Compte</th>
                        <th className="px-4 py-2">Libellé</th>
                        <th className="px-4 py-2 text-right">Net</th>
                        <th className="px-4 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border">
                      {side.rows.map((r) => (
                        <tr key={r.id}>
                          <td className="px-4 py-2 font-mono text-primary font-semibold">{r.compte}</td>
                          <td className="px-4 py-2">{r.libelle}</td>
                          <td className="px-4 py-2 text-right font-semibold tabular-nums">{fmt(r.montant_net)}</td>
                          <td className="px-4 py-2 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditBoId(r.id); setBoCote(r.cote); setBoCompte(r.compte); setBoLibelle(r.libelle);
                                  setBoBrut(String(r.montant_brut)); setBoAmort(String(r.amort_provision))
                                }}
                                className="text-primary"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdate({ ...db, bilan_ouverture: bilanOuv.filter((x) => x.id !== r.id) }, 'SUPPRESSION', 'bilan_ouverture', r.compte)}
                                className="text-danger"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-accent-clair/40 font-bold">
                        <td colSpan={2} className="px-4 py-2">TOTAL {side.titre}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{fmt(side.total)}</td>
                        <td />
                      </tr>
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        )}

        {comptaTab === 'balance' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <select value={fBalClasse} onChange={(e) => setFBalClasse(e.target.value)} className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs">
                  <option value="ALL">Toutes classes (1 à 8)</option>
                  {['1', '2', '3', '4', '5', '6', '7', '8'].map((c) => (
                    <option key={c} value={c}>Classe {c}</option>
                  ))}
                </select>
                <input value={fBalQ} onChange={(e) => setFBalQ(e.target.value)} placeholder="Rechercher compte ou intitulé..." className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${balance.equilibree ? 'bg-success/15 text-success' : 'bg-warning/15 text-secondary'}`}>
                  {balance.equilibree ? 'Balance équilibrée' : 'Écart détecté'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => imprimerBalanceGeneralePDF(db, { ...balance, lignes: balLignesFiltrees })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                <Printer className="h-4 w-4" /> Imprimer Balance Générale (PDF)
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-surface-border bg-sidebar uppercase text-foreground-muted">
                  <tr>
                    <th className="px-3 py-3">Compte</th>
                    <th className="px-3 py-3">Intitulé</th>
                    <th className="px-3 py-3 text-right">Ouv. Débit</th>
                    <th className="px-3 py-3 text-right">Ouv. Crédit</th>
                    <th className="px-3 py-3 text-right">Mvt Débit</th>
                    <th className="px-3 py-3 text-right">Mvt Crédit</th>
                    <th className="px-3 py-3 text-right">Clôt. Débit</th>
                    <th className="px-3 py-3 text-right">Clôt. Crédit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {balLignesFiltrees.map((r) => (
                    <tr key={r.compte}>
                      <td className="px-3 py-2 font-mono font-semibold text-primary">{r.compte}</td>
                      <td className="px-3 py-2 font-medium">{r.libelle}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{r.ouvertureDebit ? fmt(r.ouvertureDebit) : '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{r.ouvertureCredit ? fmt(r.ouvertureCredit) : '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{r.mvtDebit ? fmt(r.mvtDebit) : '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{r.mvtCredit ? fmt(r.mvtCredit) : '—'}</td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">{r.clotureDebit ? fmt(r.clotureDebit) : '—'}</td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">{r.clotureCredit ? fmt(r.clotureCredit) : '—'}</td>
                    </tr>
                  ))}
                  <tr className="bg-accent-clair/50 font-bold">
                    <td colSpan={2} className="px-3 py-2.5">TOTAUX GÉNÉRAUX</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(balance.totaux.ouvertureDebit)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(balance.totaux.ouvertureCredit)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(balance.totaux.mvtDebit)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(balance.totaux.mvtCredit)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-primary">{fmt(balance.totaux.clotureDebit)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-primary">{fmt(balance.totaux.clotureCredit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (mode === 'sycebnl') {
    const soldeTreso = db.comptes_tresorerie.reduce((s, c) => s + c.solde_actuel, 0)
    const soldeInit = db.comptes_tresorerie.reduce((s, c) => s + c.solde_initial, 0)
    const refConfig = REFERENTIELS_ONG[refPays]
    const fmtRef = (n: number) => formatMontantEspace(n, refConfig.devise)

    const normal = calculerSycebnlNormal({
      exercice: db.organisation.exercice_courant,
      ecritures: db.ecritures_comptables,
      bilanOuverture: db.bilan_ouverture || [],
      investissements: db.investissements,
      subventions: db.subventions,
      dons: db.dotations_dons,
      projets: db.projets,
      lignesBudgetaires: db.lignes_budgetaires,
      creancesDettes: db.creances_dettes,
      comptesTresorerie: db.comptes_tresorerie,
      personnel: db.personnel,
      adherents: db.adherents,
      cotisations: db.cotisations,
      soldeTresorerieOuverture: soldeInit,
      soldeTresorerieActuel: soldeTreso,
      modeNotes,
    })
    const smt = calculerSycebnlSmt({
      exercice: db.organisation.exercice_courant,
      mouvements: db.mouvements_tresorerie,
      soldeOuverture: soldeInit,
      investissements: db.investissements,
      subventions: db.subventions,
      dons: db.dotations_dons,
    })

    const showPage = (p: 'p0' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5') => pageLiasse === 'all' || pageLiasse === p
    const notesReglementaires = genererNotesAnnexesReglementaires(db, normal, modeNotes)
    const nbNotesVides = notesReglementaires.filter((n) => !n.hasData).length
    const notesAffichees = inclureNotesVides ? notesReglementaires : notesReglementaires.filter((n) => n.hasData)

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{refConfig.titreLiasse}</h1>
            <p className="text-sm text-foreground-muted">{refConfig.norme} · {refConfig.autorite}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={modeNotes}
              onChange={(e) => setModeNotes(e.target.value as ModeNotesAnnexes)}
              className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs font-semibold"
              title="Cadre des Notes Annexes SYCEBNL"
            >
              <option value="association_ordre">Associations, ONG & Ordres (Notes 1 à 35)</option>
              <option value="projet">Projets & Programmes (Notes 1 à 24)</option>
            </select>
            <select
              value={refPays}
              onChange={(e) => setRefPays(e.target.value as ReferentielOngCode)}
              className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs font-semibold"
            >
              {LISTE_REFERENTIELS_ONG.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.nomCourt} ({r.devise})
                </option>
              ))}
            </select>
            <div className="inline-flex rounded-lg border border-surface-border bg-surface p-1">
              <button
                onClick={() => setRegimeVue('normal')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${regimeVue === 'normal' ? 'bg-primary text-primary-foreground' : 'text-foreground-muted'}`}
              >
                Système Normal
              </button>
              <button
                onClick={() => setRegimeVue('smt')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${regimeVue === 'smt' ? 'bg-primary text-primary-foreground' : 'text-foreground-muted'}`}
              >
                Système Minimal (SMT)
              </button>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={inclureNotesVides}
                onChange={(e) => setInclureNotesVides(e.target.checked)}
                className="accent-primary"
              />
              <span>Inclure notes vides ({nbNotesVides})</span>
            </label>
            <button
              onClick={() =>
                exporterLiasseSycebnlPDF({
                  organisation: db.organisation,
                  regime: regimeVue,
                  referentiel: refPays,
                  normal,
                  smt,
                  notesReglementaires: notesAffichees,
                  comptesBanque: db.comptes_tresorerie
                    .filter((c) => c.type_compte === 'banque')
                    .map((c) => ({ banque: c.intitule, numero: c.numero_compte || c.code })),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Download className="h-4 w-4" /> Exporter Liasse PDF
            </button>
          </div>
        </div>

        {/* Sélecteur des pages de la liasse */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-surface-border bg-surface p-2 text-xs font-medium">
          {[
            { id: 'all', label: 'Toutes les pages' },
            { id: 'p0', label: 'Page de Garde' },
            { id: 'p1', label: 'Page 1 : Identification' },
            { id: 'p2', label: regimeVue === 'normal' ? 'Page 2 : Bilan' : 'Page 2 : Recettes & Dépenses' },
            { id: 'p3', label: regimeVue === 'normal' ? 'Page 3 : Compte de Résultat' : 'Page 3 : Biens & Créances' },
            ...(regimeVue === 'normal'
              ? [
                { id: 'p4', label: 'Page 4 : Flux de Trésorerie' },
                { id: 'p5', label: 'Page 5 : Notes Annexes' },
              ]
              : []),
          ].map((pg) => (
            <button
              key={pg.id}
              onClick={() => setPageLiasse(pg.id as typeof pageLiasse)}
              className={`rounded-lg px-3 py-1.5 transition ${pageLiasse === pg.id ? 'bg-primary text-primary-foreground' : 'text-foreground-muted hover:bg-sidebar'}`}
            >
              {pg.label}
            </button>
          ))}
        </div>

        {/* PAGE DE GARDE OFFICIELLE (Adaptée au pays) */}
        {showPage('p0') && (
          <div className="rounded-xl border border-surface-border bg-surface p-6 space-y-6">
            <div className="text-xs font-bold uppercase leading-relaxed">
              <div>
                {refConfig.code === 'OHADA' && db.organisation.pays
                  ? `REPUBLIQUE DU ${db.organisation.pays.toUpperCase()}`
                  : refConfig.couverture.enteteLigne1}
              </div>
              <div>{refConfig.couverture.enteteLigne2}</div>
              <div>{refConfig.couverture.enteteLigne3}</div>
              <div>{refConfig.couverture.enteteLigne4}</div>
            </div>

            <div className="text-center space-y-2 border-y border-dashed border-surface-border py-4">
              <div className="text-base font-extrabold uppercase">{refConfig.couverture.titreLigne1}</div>
              <div className="text-sm font-bold uppercase">{refConfig.couverture.titreLigne2}</div>
              <div className="pt-2 text-sm font-bold">{refConfig.couverture.labelExerciceClos} <span className="ml-2">31/12/{db.organisation.exercice_courant}</span></div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="text-center font-bold underline uppercase">{refConfig.couverture.labelDesignation}</div>
              <div className="grid gap-2 border-b border-dotted border-surface-border pb-3">
                <div><strong>{refConfig.couverture.labelDenomination}</strong> {db.organisation.nom}</div>
                <div className="text-xs text-foreground-muted">
                  {refConfig.code === 'NG' || refConfig.code === 'GH'
                    ? '(or full name of authorized representative)'
                    : '(ou nom et prénoms du responsable / de l’entité)'}
                </div>
                <div><strong>{refConfig.couverture.labelSigle}</strong> {db.organisation.sigle || '—'}</div>
                <div><strong>{refConfig.couverture.labelAdresse}</strong> {db.organisation.adresse || '—'}</div>
                <div><strong>{refConfig.couverture.labelIdFiscal}</strong> {db.organisation.numero_recepisse || '—'}</div>
              </div>
              <div className="text-center text-base font-extrabold underline uppercase pt-1">
                {refConfig.code === 'NG' || refConfig.code === 'GH'
                  ? 'FULL DISCLOSURE / ACCRUAL IPSAS'
                  : regimeVue === 'normal'
                    ? 'SYSTEME NORMAL'
                    : 'SYSTEME MINIMAL DE TRESORERIE (SMT)'}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="rounded border border-surface-border p-3 space-y-1.5">
                <div className="font-bold pb-1 border-b border-surface-border">{refConfig.couverture.labelDocsDeposes}</div>
                {(refConfig.code === 'NG' || refConfig.code === 'GH'
                  ? [
                      'Entity Identification & Statutory Particulars',
                      'Statement of Financial Position',
                      'Statement of Financial Performance',
                      'Statement of Cash Flows',
                      'Notes to the Financial Statements',
                    ]
                  : regimeVue === 'normal'
                    ? [
                        'Fiche d’identification et renseignements divers',
                        'Bilan',
                        refConfig.code === 'MA' ? 'Compte de Produits et Charges (CPC)' : 'Compte de résultat',
                        refConfig.code === 'MA' ? 'Tableau des Emplois et Ressources (TER)' : 'Tableau des flux de trésorerie',
                        refConfig.code === 'MA' ? 'ETIC (Notes annexes)' : 'Notes annexées',
                      ]
                    : [
                        'Fiche d’identification et renseignements divers',
                        'État des Recettes & Dépenses (SMT)',
                        'État simplifié des Biens, Créances & Dons',
                      ]
                ).map((docName) => (
                  <div key={docName} className="flex items-center justify-between border-b border-surface-border/60 py-1">
                    <span>{docName}</span>
                    <span className="font-bold text-primary">☑</span>
                  </div>
                ))}
                <div className="pt-2 text-foreground-muted">Nombre de pages déposées par exemplaire : .........</div>
                <div className="text-foreground-muted">Nombre d’exemplaires déposés : .........</div>
              </div>
              <div className="rounded border border-surface-border p-3 space-y-3 text-center">
                <div className="border-b border-surface-border pb-4 font-semibold">{refConfig.couverture.labelDateDepot}</div>
                <div className="border-b border-surface-border pb-8 font-semibold">{refConfig.couverture.labelAgentReception}</div>
                <div className="pb-6 font-semibold">{refConfig.couverture.labelSignatureCachet}</div>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 1 : FICHE D'IDENTIFICATION ET RENSEIGNEMENTS DIVERS (Adaptée au pays) */}
        {showPage('p1') && (
          <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4 text-xs">
            <h2 className="text-center text-sm font-extrabold uppercase text-primary">
              {refConfig.identification.titre}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-surface-border">
                <tbody>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-semibold">Dénomination sociale :</td>
                    <td className="border-r border-surface-border p-2 font-bold" colSpan={3}>{db.organisation.nom}</td>
                    <td className="border-r border-surface-border p-2 font-semibold">Sigle usuel :</td>
                    <td className="p-2 font-bold">{db.organisation.sigle || '—'}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-semibold">Adresse :</td>
                    <td className="p-2" colSpan={5}>{db.organisation.adresse || '—'}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-semibold">N° d’identification fiscale :</td>
                    <td className="border-r border-surface-border p-2">{db.organisation.numero_recepisse || '—'}</td>
                    <td className="border-r border-surface-border p-2 font-semibold">Exercice clos le :</td>
                    <td className="border-r border-surface-border p-2 font-bold">31/12/{db.organisation.exercice_courant}</td>
                    <td className="border-r border-surface-border p-2 font-semibold">Durée (mois) :</td>
                    <td className="p-2 font-bold">12</td>
                  </tr>
                  <tr className="border-b border-surface-border bg-sidebar/50">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZA</td>
                    <td className="border-r border-surface-border p-2 font-semibold">EXERCICE COMPTABLE :</td>
                    <td className="border-r border-surface-border p-2">DU : 01/01/{db.organisation.exercice_courant}</td>
                    <td className="p-2" colSpan={3}>AU : 31/12/{db.organisation.exercice_courant}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZB</td>
                    <td className="border-r border-surface-border p-2 font-semibold">DATE D’ARRETE EFFECTIF DES COMPTES :</td>
                    <td className="p-2" colSpan={4}>31/12/{db.organisation.exercice_courant}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZC</td>
                    <td className="border-r border-surface-border p-2 font-semibold">EXERCICE PRECEDENT CLOS LE :</td>
                    <td className="border-r border-surface-border p-2">31/12/{db.organisation.exercice_courant - 1}</td>
                    <td className="p-2" colSpan={3}>DUREE EXERCICE PRECEDENT EN MOIS : 12</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZD</td>
                    <td className="border-r border-surface-border p-2">{refConfig.identification.labelGreffe} : {db.organisation.greffe || '—'}</td>
                    <td className="border-r border-surface-border p-2" colSpan={2}>{refConfig.identification.labelRegistre} : {db.organisation.numero_rccm || db.organisation.numero_recepisse || '—'}</td>
                    <td className="p-2" colSpan={2}>N° Répertoire : {db.organisation.numero_repertoire || '—'}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZE</td>
                    <td className="border-r border-surface-border p-2">{refConfig.identification.labelCaisseSociale} : {db.organisation.numero_caisse_sociale || '—'}</td>
                    <td className="border-r border-surface-border p-2" colSpan={2}>Code Importateur : —</td>
                    <td className="p-2" colSpan={2}>Code activité : {db.organisation.code_activite || '—'}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZF</td>
                    <td className="border-r border-surface-border p-2 font-bold" colSpan={3}>{db.organisation.nom}</td>
                    <td className="p-2" colSpan={2}>Sigle : {db.organisation.sigle || '—'}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZG</td>
                    <td className="border-r border-surface-border p-2">Tél. : {db.organisation.telephone || '—'}</td>
                    <td className="border-r border-surface-border p-2">BP : {db.organisation.boite_postale || '—'}</td>
                    <td className="p-2" colSpan={3}>Ville : {db.organisation.ville || db.organisation.pays}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZH</td>
                    <td className="p-2" colSpan={5}>Adresse géographique complète : {db.organisation.adresse || '—'} ({db.organisation.pays})</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-mono font-bold">ZI</td>
                    <td className="border-r border-surface-border p-2 font-semibold" colSpan={4}>{db.organisation.activite_principale || db.organisation.type_structure.replace('_', ' ')}</td>
                    <td className="p-2">% capac. util. : 100</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-semibold" colSpan={2}>Personne à contacter :</td>
                    <td className="p-2" colSpan={4}>{db.organisation.personne_contact || db.organisation.nom}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-semibold" colSpan={2}>Comptable ({refConfig.identification.labelExpertOrdre}) :</td>
                    <td className="p-2" colSpan={4}>{db.organisation.expert_comptable || 'Service Comptable Interne'}</td>
                  </tr>
                  <tr className="border-b border-surface-border">
                    <td className="border-r border-surface-border p-2 font-semibold" colSpan={2}>Commissaires aux comptes :</td>
                    <td className="p-2" colSpan={4}>{db.organisation.commissaires_comptes || '—'}</td>
                  </tr>
                  <tr>
                    <td className="border-r border-surface-border p-2" colSpan={4}>
                      <strong>{refConfig.identification.labelCertifie} :</strong> ☐ Non assujettie · ☐ Non · ☐ Oui avec réserves · ☐ Oui sans réserves
                    </td>
                    <td className="p-2" colSpan={2}>
                      <strong>{refConfig.identification.labelApprouveAG} :</strong> ☐ Non · ☐ Oui
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded border border-surface-border p-3 space-y-1.5">
                <div><strong>Nom du signataire :</strong> {db.organisation.signataire_nom || 'Direction / Présidence'}</div>
                <div><strong>Qualité du signataire :</strong> {db.organisation.signataire_qualite || 'Président(e) / Directeur(trice)'}</div>
                <div className="text-foreground-muted pt-1">Date de signature : ..............................</div>
                <div className="text-foreground-muted pt-3">Signature :</div>
              </div>
              <div className="rounded border border-surface-border p-3">
                <div className="font-bold pb-1.5 border-b border-surface-border mb-1.5">{refConfig.identification.labelDomiciliations}</div>
                {db.comptes_tresorerie.filter((c) => c.type_compte === 'banque').map((b) => (
                  <div key={b.id} className="flex justify-between py-1 border-b border-surface-border/50">
                    <span className="font-medium">{b.intitule}</span>
                    <span className="font-mono">{b.numero_compte || b.code}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {regimeVue === 'normal' ? (
          <div className="space-y-6">
            {showPage('p2') && (
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <h2 className="mb-3 font-bold text-primary">Page 2 — {refConfig.titreBilan}</h2>
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-surface-border text-xs uppercase text-foreground-muted">
                      <tr><th className="py-2 text-left">Réf</th><th className="py-2 text-left">Actif</th><th className="py-2 text-center">Note</th><th className="py-2 text-right">Net N</th><th className="py-2 text-right">Net N-1</th></tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border">
                      {normal.bilan.actif.map((r) => (
                        <tr key={r.ref}><td className="py-2 font-mono text-xs">{r.ref}</td><td className="py-2">{r.libelle}</td><td className="py-2 text-center font-mono text-xs text-foreground-muted">{r.note}</td><td className="py-2 text-right font-semibold tabular-nums">{fmtRef(r.net)}</td><td className="py-2 text-right text-foreground-muted tabular-nums">{fmtRef(r.netN1)}</td></tr>
                      ))}
                      <tr className="bg-accent-clair/50 font-bold"><td colSpan={3} className="py-2">TOTAL ACTIF NET</td><td className="py-2 text-right tabular-nums">{fmtRef(normal.bilan.totalActifNet)}</td><td className="py-2 text-right tabular-nums">0</td></tr>
                    </tbody>
                  </table>
                  </div>
                  <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-surface-border text-xs uppercase text-foreground-muted">
                      <tr><th className="py-2 text-left">Réf</th><th className="py-2 text-left">Passif</th><th className="py-2 text-center">Note</th><th className="py-2 text-right">Net N</th><th className="py-2 text-right">Net N-1</th></tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border">
                      {normal.bilan.passif.map((r) => (
                        <tr key={r.ref}><td className="py-2 font-mono text-xs">{r.ref}</td><td className="py-2">{r.libelle}</td><td className="py-2 text-center font-mono text-xs text-foreground-muted">{r.note}</td><td className="py-2 text-right font-semibold tabular-nums">{fmtRef(r.net)}</td><td className="py-2 text-right text-foreground-muted tabular-nums">{fmtRef(r.netN1)}</td></tr>
                      ))}
                      <tr className="bg-accent-clair/50 font-bold"><td colSpan={3} className="py-2">TOTAL PASSIF NET</td><td className="py-2 text-right tabular-nums">{fmtRef(normal.bilan.totalPassifNet)}</td><td className="py-2 text-right tabular-nums">0</td></tr>
                    </tbody>
                  </table>
                  </div>
                </div>
              </div>
            )}

            {showPage('p3') && (
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <h2 className="mb-3 font-bold text-primary">Page 3 — {refConfig.titreResultat}</h2>
                <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-surface-border text-xs uppercase text-foreground-muted">
                    <tr><th className="py-2 text-left">Réf</th><th className="py-2 text-left">Libellés</th><th className="py-2 text-center">Note</th><th className="py-2 text-right">Exercice N</th><th className="py-2 text-right">Exercice N-1</th></tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {normal.compteResultat.ressources.map((r) => (
                      <tr key={r.ref}><td className="py-1.5 font-mono text-xs">{r.ref}</td><td className="py-1.5">{r.libelle}</td><td className="py-1.5 text-center font-mono text-xs text-foreground-muted">{r.note}</td><td className="py-1.5 text-right text-success font-medium tabular-nums">{fmtRef(r.montant)}</td><td className="py-1.5 text-right text-foreground-muted tabular-nums">{fmtRef(r.montantN1)}</td></tr>
                    ))}
                    <tr className="font-bold bg-sidebar"><td colSpan={3} className="py-2">{refConfig.labelRessources}</td><td className="py-2 text-right text-success tabular-nums">{fmtRef(normal.compteResultat.totalRessources)}</td><td className="py-2 text-right tabular-nums">0</td></tr>
                    {normal.compteResultat.emplois.map((e) => (
                      <tr key={e.ref}><td className="py-1.5 font-mono text-xs">{e.ref}</td><td className="py-1.5">{e.libelle}</td><td className="py-1.5 text-center font-mono text-xs text-foreground-muted">{e.note}</td><td className="py-1.5 text-right text-danger font-medium tabular-nums">{fmtRef(e.montant)}</td><td className="py-1.5 text-right text-foreground-muted tabular-nums">{fmtRef(e.montantN1)}</td></tr>
                    ))}
                    <tr className="font-bold bg-sidebar"><td colSpan={3} className="py-2">{refConfig.labelEmplois}</td><td className="py-2 text-right text-danger tabular-nums">{fmtRef(normal.compteResultat.totalEmplois)}</td><td className="py-2 text-right tabular-nums">0</td></tr>
                    <tr className="font-bold bg-accent-clair/50"><td colSpan={3} className="py-2.5">{refConfig.labelResultat}</td><td className="py-2.5 text-right text-primary tabular-nums">{fmtRef(normal.compteResultat.excedentOuDeficit)}</td><td className="py-2.5 text-right tabular-nums">0</td></tr>
                  </tbody>
                </table>
                </div>
              </div>
            )}

            {showPage('p4') && (
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <h2 className="mb-3 font-bold text-primary">Page 4 — {refConfig.titreFlux}</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>Flux opérationnels</span><span className="font-semibold tabular-nums">{fmtRef(normal.fluxTresorerie.fluxOperationnels)}</span></div>
                  <div className="flex justify-between"><span>Flux d’investissement</span><span className="font-semibold tabular-nums">{fmtRef(normal.fluxTresorerie.fluxInvestissement)}</span></div>
                  <div className="flex justify-between"><span>Flux de financement</span><span className="font-semibold tabular-nums">{fmtRef(normal.fluxTresorerie.fluxFinancement)}</span></div>
                  <div className="flex justify-between border-t border-surface-border pt-2"><span>Trésorerie d’ouverture</span><span className="font-semibold tabular-nums">{fmtRef(normal.fluxTresorerie.tresorerieOuverture)}</span></div>
                  <div className="flex justify-between font-bold text-primary"><span>Trésorerie de clôture</span><span className="tabular-nums">{fmtRef(normal.fluxTresorerie.tresorerieCloture)}</span></div>
                </div>
              </div>
            )}

            {showPage('p5') && (
              <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-primary">
                    Page 5 — {refConfig.titreAnnexe} ({modeNotes === 'projet' ? 'Projets : Notes 1 à 24' : 'Associations, ONG & Ordres : Notes 1 à 35'})
                  </h2>
                  <span className="rounded-full bg-accent-clair px-3 py-1 text-xs font-semibold text-primary">
                    {notesAffichees.length} / {notesReglementaires.length} note(s) affichée(s)
                  </span>
                </div>

                <div className="space-y-4">
                  {notesAffichees.map((note) => (
                    <div key={note.code} className="rounded-lg border border-surface-border p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-primary">{note.code} — {note.titre}</h3>
                        {!note.hasData && (
                          <span className="rounded bg-sidebar px-2 py-0.5 text-[10px] font-medium text-foreground-muted">
                            Sans données (0)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-foreground-muted">{note.commentaire}</p>
                      {note.colonnes && note.lignes && note.lignes.length > 0 && (
                        <div className="overflow-x-auto pt-1">
                          <table className="w-full text-xs">
                            <thead className="border-b border-surface-border text-foreground-muted">
                              <tr>{note.colonnes.map((col) => <th key={col} className="py-1.5 pr-3 text-left">{col}</th>)}</tr>
                            </thead>
                            <tbody className="divide-y divide-surface-border">
                              {note.lignes.map((row, idx) => (
                                <tr key={idx}>{row.map((cell, cIdx) => <td key={cIdx} className="py-1.5 pr-3 tabular-nums">{cell}</td>)}</tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {showPage('p2') && (
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <h2 className="mb-4 font-bold text-primary">Page 2 — Système Minimal de Trésorerie (SMT) — Recettes & Dépenses</h2>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="overflow-x-auto">
                    <h3 className="mb-2 text-sm font-semibold text-success">Encaissements / Recettes</h3>
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-surface-border">
                        {smt.recettes.map((r) => (
                          <tr key={r.categorie}><td className="py-2">{r.categorie}</td><td className="py-2 text-right font-semibold tabular-nums">{fmtRef(r.montant)}</td></tr>
                        ))}
                        <tr className="font-bold bg-sidebar"><td className="py-2">TOTAL RECETTES</td><td className="py-2 text-right text-success tabular-nums">{fmtRef(smt.totalRecettes)}</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="overflow-x-auto">
                    <h3 className="mb-2 text-sm font-semibold text-danger">Décaissements / Dépenses</h3>
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-surface-border">
                        {smt.depenses.map((d) => (
                          <tr key={d.categorie}><td className="py-2">{d.categorie}</td><td className="py-2 text-right font-semibold tabular-nums">{fmtRef(d.montant)}</td></tr>
                        ))}
                        <tr className="font-bold bg-sidebar"><td className="py-2">TOTAL DÉPENSES</td><td className="py-2 text-right text-danger tabular-nums">{fmtRef(smt.totalDepenses)}</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="mt-6 grid gap-4 border-t border-surface-border pt-4 sm:grid-cols-3 text-sm">
                  <div>Solde d’ouverture : <span className="font-bold tabular-nums">{fmtRef(smt.soldeOuverture)}</span></div>
                  <div>Variation nette : <span className="font-bold tabular-nums">{fmtRef(smt.variation)}</span></div>
                  <div>Trésorerie de clôture : <span className="font-bold text-primary tabular-nums">{fmtRef(smt.soldeCloture)}</span></div>
                </div>
              </div>
            )}

            {showPage('p3') && (
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <h2 className="mb-3 font-bold text-primary">Page 3 — État Simplifié des Biens, Créances & Dons (SMT)</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>Immobilisations & équipements nets</span><span className="font-semibold tabular-nums">{fmtRef(smt.biensEtCreances.immobilisationsNettes)}</span></div>
                  <div className="flex justify-between"><span>Subventions accordées restant à recevoir</span><span className="font-semibold tabular-nums">{fmtRef(smt.biensEtCreances.subventionsARecevoir)}</span></div>
                  <div className="flex justify-between"><span>Total des dotations & dons de l’exercice</span><span className="font-semibold tabular-nums">{fmtRef(smt.biensEtCreances.totalDonsExercice)}</span></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  if (mode === 'investissements') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Investissements & Immobilisations</h1>
          <button
            onClick={() => imprimerListeInvestissementsPDF(db)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Printer className="h-4 w-4" /> Imprimer liste (PDF)
          </button>
        </div>
        <form onSubmit={addInvestissement} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-5">
            <input value={invCode} onChange={(e) => setInvCode(e.target.value)} placeholder="Code immo" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={invDes} onChange={(e) => setInvDes(e.target.value)} placeholder="Désignation *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={invCat} onChange={(e) => setInvCat(e.target.value as Investissement['categorie'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {listes.types_investissement.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <input type="number" value={invVal} onChange={(e) => setInvVal(e.target.value)} placeholder="Valeur d’origine" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={invDuree} onChange={(e) => setInvDuree(e.target.value)} placeholder="Durée amort. (ans)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <select value={invProjet} onChange={(e) => setInvProjet(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {db.projets.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
            </select>
            <select value={invBenef} onChange={(e) => setInvBenef(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2">
              <option value="">Destinataire : Entité (Siège / Projet)</option>
              {db.beneficiaires.map((b) => <option key={b.id} value={b.id}>Bénéficiaire : {b.code} — {b.nom_complet}</option>)}
            </select>
            <div className="flex gap-2">
              <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                <Plus className="h-4 w-4" /> {editInvId ? 'Modifier' : 'Enregistrer'}
              </button>
              {editInvId && (
                <button
                  type="button"
                  onClick={() => { setEditInvId(null); setInvCode(''); setInvDes(''); setInvVal('') }}
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm hover:bg-sidebar"
                >
                  Annuler
                </button>
              )}
            </div>
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Désignation</th>
                <th className="px-4 py-3">Destinataire / Projet</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3 text-right">Valeur d’origine</th>
                <th className="px-4 py-3 text-right">Amort. cumulé</th>
                <th className="px-4 py-3 text-right">VNC</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.investissements.map((i) => {
                const ben = db.beneficiaires.find((b) => b.id === i.beneficiaire_id)
                const pr = db.projets.find((p) => p.id === i.projet_id)
                return (
                  <tr key={i.id}>
                    <td className="px-4 py-3 font-mono text-primary font-semibold">{i.code_immo}</td>
                    <td className="px-4 py-3 font-medium">{i.designation}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-medium">{ben ? `${ben.code} — ${ben.nom_complet}` : 'Entité (Siège)'}</span>
                      {pr && <span className="block text-foreground-muted">{pr.code}</span>}
                    </td>
                    <td className="px-4 py-3">{i.categorie}</td>
                    <td className="px-4 py-3 text-right">{fmt(i.valeur_origine)}</td>
                    <td className="px-4 py-3 text-right">{fmt(i.amortissement_cumule)}</td>
                    <td className="px-4 py-3 text-right font-bold">{fmt(Math.max(0, i.valeur_origine - i.amortissement_cumule))}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditInvId(i.id)
                            setInvCode(i.code_immo)
                            setInvDes(i.designation)
                            setInvCat(i.categorie)
                            setInvVal(String(i.valeur_origine))
                            setInvDuree(String(i.duree_amortissement_ans))
                            setInvProjet(i.projet_id)
                            setInvBenef(i.beneficiaire_id || '')
                          }}
                          title="Modifier"
                          className="text-primary hover:opacity-80"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => onUpdate({ ...db, investissements: db.investissements.filter((x) => x.id !== i.id) }, 'SUPPRESSION', 'investissement', i.code_immo)} className="text-danger">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  if (mode === 'donateurs') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Registre des Donateurs & Mécènes</h1>
          <p className="text-sm text-foreground-muted">Suivi nominatif des donateurs particuliers, entreprises, diaspora et fondations avec cumul automatique des dons.</p>
        </div>
        <form onSubmit={addDonateur} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <input value={regNom} onChange={(e) => setRegNom(e.target.value)} placeholder="Nom / Raison sociale *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={regType} onChange={(e) => setRegType(e.target.value as Donateur['type_donateur'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {listes.types_donateur.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <input value={regPays} onChange={(e) => setRegPays(e.target.value)} placeholder="Pays" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={regTel} onChange={(e) => setRegTel(e.target.value)} placeholder="Téléphone" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="Email" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={regNotes} onChange={(e) => setRegNotes(e.target.value)} placeholder="Notes / Préférences" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-4" />
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover sm:col-span-2">
              <Plus className="h-4 w-4" /> Inscrire au registre
            </button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Donateur</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3 text-right">Dons enregistrés</th>
                <th className="px-4 py-3 text-right">Cumul</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.donateurs.map((d) => {
                const donsAssocies = db.dotations_dons.filter(
                  (x) => x.partenaire_id === d.id || x.donateur.toLowerCase() === d.nom.toLowerCase()
                )
                const cumul = donsAssocies.reduce((s, x) => s + x.valeur_estimee, 0)
                return (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-primary">{d.code}</td>
                    <td className="px-4 py-3 font-medium">{d.nom} <span className="block text-xs text-foreground-muted">{d.pays} {d.notes ? `· ${d.notes}` : ''}</span></td>
                    <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{d.type_donateur}</span></td>
                    <td className="px-4 py-3 text-xs text-foreground-muted">{d.telephone} {d.email}</td>
                    <td className="px-4 py-3 text-right">{donsAssocies.length}</td>
                    <td className="px-4 py-3 text-right font-bold text-success tabular-nums">{fmt(cumul)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => onUpdate({ ...db, donateurs: db.donateurs.filter((x) => x.id !== d.id) }, 'SUPPRESSION', 'donateur', d.code)} className="text-danger">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dotations, Dons & Mécénat</h1>
      <form onSubmit={addDon} className="rounded-xl border border-surface-border bg-surface p-4">
        <div className="grid gap-3 sm:grid-cols-5">
          <select value={donType} onChange={(e) => setDonType(e.target.value as DotationDon['type_apport'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            <option value="don_numeraire">Don en numéraire</option>
            <option value="don_nature">Don en nature</option>
            <option value="dotation_fonds_associatif">Dotation fonds associatif</option>
            <option value="subvention_equipement">Subvention d’équipement</option>
            <option value="mecenat_competence">Mécénat de compétences</option>
          </select>
          <input value={donateur} onChange={(e) => setDonateur(e.target.value)} placeholder="Donateur / Mécène *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input type="number" value={donVal} onChange={(e) => setDonVal(e.target.value)} placeholder="Valeur estimée (FCFA) *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input value={donDesc} onChange={(e) => setDonDesc(e.target.value)} placeholder="Description / Affectation" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <select value={donProjet} onChange={(e) => setDonProjet(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            {db.projets.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
          </select>
          <select value={donBenef} onChange={(e) => setDonBenef(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2">
            <option value="">Destinataire : Entité / Fonds associatifs</option>
            {db.beneficiaires.map((b) => <option key={b.id} value={b.id}>Bénéficiaire : {b.code} — {b.nom_complet}</option>)}
          </select>
          <div className="flex gap-2">
            <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> {editDonId ? 'Modifier' : 'Enregistrer'}
            </button>
            {editDonId && (
              <button
                type="button"
                onClick={() => { setEditDonId(null); setDonateur(''); setDonVal(''); setDonDesc('') }}
                className="rounded-lg border border-surface-border px-3 py-2 text-sm hover:bg-sidebar"
              >
                Annuler
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
            <tr>
              <th className="px-4 py-3">Reçu N°</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Donateur</th>
              <th className="px-4 py-3">Destinataire / Projet</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Valeur</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {db.dotations_dons.map((d) => {
              const ben = db.beneficiaires.find((b) => b.id === d.beneficiaire_id)
              const pr = db.projets.find((p) => p.id === d.projet_id)
              return (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-primary">{d.recu_fiscal_numero}</td>
                  <td className="px-4 py-3">{d.type_apport}</td>
                  <td className="px-4 py-3 font-medium">{d.donateur}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-medium">{ben ? `${ben.code} — ${ben.nom_complet}` : 'Entité'}</span>
                    {pr && <span className="block text-foreground-muted">{pr.code}</span>}
                  </td>
                  <td className="px-4 py-3">{d.description}</td>
                  <td className="px-4 py-3 text-right font-bold text-success">{fmt(d.valeur_estimee)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditDonId(d.id)
                          setDonType(d.type_apport)
                          setDonateur(d.donateur)
                          setDonVal(String(d.valeur_estimee))
                          setDonDesc(d.description)
                          setDonProjet(d.projet_id)
                          setDonBenef(d.beneficiaire_id || '')
                        }}
                        title="Modifier"
                        className="text-primary hover:opacity-80"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => onUpdate({ ...db, dotations_dons: db.dotations_dons.filter((x) => x.id !== d.id) }, 'SUPPRESSION', 'dotation_don', d.recu_fiscal_numero)} className="text-danger">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

