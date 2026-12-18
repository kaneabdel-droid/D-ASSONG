'use client'

import { useState } from 'react'
import { Download, Plus, Trash2 } from 'lucide-react'
import type { DAssongDatabase, DotationDon, EcritureComptable, Investissement, MouvementTresorerie } from '@/lib/types'
import { calculerSycebnlNormal, calculerSycebnlSmt, exporterLiasseSycebnlPDF, type RegimeSycebnl } from '@/lib/sycebnl'
import { LISTE_REFERENTIELS_ONG, REFERENTIELS_ONG, type ReferentielOngCode } from '@/lib/referentiels-ong'
import { exporterRapportTresoreriePDF } from '@/lib/reports-pdf'

export function FinanceSycebnlView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'tresorerie' | 'comptabilite' | 'sycebnl' | 'investissements' | 'dons'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} ${db.organisation.devise}`
  const [regimeVue, setRegimeVue] = useState<RegimeSycebnl>(db.organisation.regime_sycebnl)
  const [refPays, setRefPays] = useState<ReferentielOngCode>('OHADA')

  // Trésorerie form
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

  // Investissements form
  const [invCode, setInvCode] = useState('')
  const [invDes, setInvDes] = useState('')
  const [invCat, setInvCat] = useState<Investissement['categorie']>('equipement_projet')
  const [invVal, setInvVal] = useState('')
  const [invDuree, setInvDuree] = useState('5')

  // Dons & Dotations form
  const [donType, setDonType] = useState<DotationDon['type_apport']>('don_numeraire')
  const [donateur, setDonateur] = useState('')
  const [donVal, setDonVal] = useState('')
  const [donDesc, setDonDesc] = useState('')

  const addMouvement = (e: React.FormEvent) => {
    e.preventDefault()
    const montant = Number(mvMontant || 0)
    if (!mvLibelle.trim() || montant <= 0) return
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
    const item: Investissement = {
      id: `inv-${Date.now()}`,
      projet_id: db.projets[0]?.id || '',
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
    const item: DotationDon = {
      id: `don-${Date.now()}`,
      projet_id: db.projets[0]?.id || '',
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
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Trésorerie & Rapports</h1>
          <button
            onClick={() => exporterRapportTresoreriePDF(db)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Download className="h-4 w-4" /> Rapport de Trésorerie (PDF)
          </button>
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
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> Enregistrer
            </button>
          </div>
        </form>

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
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.mouvements_tresorerie.map((m) => (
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  if (mode === 'comptabilite') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Comptabilité SYCEBNL — Journaux & Écritures</h1>
        <form onSubmit={addEcriture} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <select value={ecJournal} onChange={(e) => setEcJournal(e.target.value as EcritureComptable['journal'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="BQ">BQ — Banque</option>
              <option value="CA">CA — Caisse</option>
              <option value="AC">AC — Achats</option>
              <option value="VT">VT — Ressources/Dons</option>
              <option value="OD">OD — Opérations Diverses</option>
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
              {db.ecritures_comptables.map((e) => (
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
      </div>
    )
  }

  if (mode === 'sycebnl') {
    const soldeTreso = db.comptes_tresorerie.reduce((s, c) => s + c.solde_actuel, 0)
    const soldeInit = db.comptes_tresorerie.reduce((s, c) => s + c.solde_initial, 0)
    const normal = calculerSycebnlNormal({
      exercice: db.organisation.exercice_courant,
      ecritures: db.ecritures_comptables,
      investissements: db.investissements,
      subventions: db.subventions,
      soldeTresorerieActuel: soldeTreso,
    })
    const smt = calculerSycebnlSmt({
      exercice: db.organisation.exercice_courant,
      mouvements: db.mouvements_tresorerie,
      soldeOuverture: soldeInit,
    })

    const refConfig = REFERENTIELS_ONG[refPays]
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{refConfig.titreLiasse}</h1>
            <p className="text-sm text-foreground-muted">{refConfig.norme} · {refConfig.autorite}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
            <button
              onClick={() => exporterLiasseSycebnlPDF({ organisationNom: db.organisation.nom, regime: regimeVue, referentiel: refPays, normal, smt })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Download className="h-4 w-4" /> Exporter Liasse PDF
            </button>
          </div>
        </div>

        {regimeVue === 'normal' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-surface-border bg-surface p-5">
              <h2 className="mb-3 font-bold text-primary">Bilan SYCEBNL — Actif & Passif</h2>
              <table className="w-full text-sm">
                <thead className="border-b border-surface-border text-xs uppercase text-foreground-muted">
                  <tr><th className="py-2 text-left">Réf</th><th className="py-2 text-left">Actif</th><th className="py-2 text-right">Net</th></tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {normal.bilan.actif.map((r) => (
                    <tr key={r.ref}><td className="py-2 font-mono text-xs">{r.ref}</td><td className="py-2">{r.libelle}</td><td className="py-2 text-right font-semibold">{fmt(r.net)}</td></tr>
                  ))}
                  <tr className="bg-accent-clair/40 font-bold"><td colSpan={2} className="py-2">TOTAL ACTIF NET</td><td className="py-2 text-right">{fmt(normal.bilan.totalActifNet)}</td></tr>
                </tbody>
              </table>
              <table className="mt-5 w-full text-sm">
                <thead className="border-b border-surface-border text-xs uppercase text-foreground-muted">
                  <tr><th className="py-2 text-left">Réf</th><th className="py-2 text-left">Passif</th><th className="py-2 text-right">Net</th></tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {normal.bilan.passif.map((r) => (
                    <tr key={r.ref}><td className="py-2 font-mono text-xs">{r.ref}</td><td className="py-2">{r.libelle}</td><td className="py-2 text-right font-semibold">{fmt(r.net)}</td></tr>
                  ))}
                  <tr className="bg-accent-clair/40 font-bold"><td colSpan={2} className="py-2">TOTAL PASSIF NET</td><td className="py-2 text-right">{fmt(normal.bilan.totalPassifNet)}</td></tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <h2 className="mb-3 font-bold text-primary">Compte de Résultat EBNL (CER)</h2>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-surface-border">
                    {normal.compteResultat.ressources.map((r) => (
                      <tr key={r.ref}><td className="py-1.5 font-mono text-xs">{r.ref}</td><td className="py-1.5">{r.libelle}</td><td className="py-1.5 text-right text-success font-medium">{fmt(r.montant)}</td></tr>
                    ))}
                    <tr className="font-bold bg-sidebar"><td colSpan={2} className="py-2">TOTAL RESSOURCES</td><td className="py-2 text-right text-success">{fmt(normal.compteResultat.totalRessources)}</td></tr>
                    {normal.compteResultat.emplois.map((e) => (
                      <tr key={e.ref}><td className="py-1.5 font-mono text-xs">{e.ref}</td><td className="py-1.5">{e.libelle}</td><td className="py-1.5 text-right text-danger font-medium">{fmt(e.montant)}</td></tr>
                    ))}
                    <tr className="font-bold bg-sidebar"><td colSpan={2} className="py-2">TOTAL EMPLOIS</td><td className="py-2 text-right text-danger">{fmt(normal.compteResultat.totalEmplois)}</td></tr>
                    <tr className="font-bold bg-accent-clair/50"><td colSpan={2} className="py-2.5">EXCÉDENT / DÉFICIT DE L’EXERCICE</td><td className="py-2.5 text-right text-primary">{fmt(normal.compteResultat.excedentOuDeficit)}</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <h2 className="mb-2 font-bold text-primary">Tableau des Flux de Trésorerie (TFT)</h2>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between"><span>Flux opérationnels</span><span className="font-semibold">{fmt(normal.fluxTresorerie.fluxOperationnels)}</span></div>
                  <div className="flex justify-between"><span>Flux d’investissement</span><span className="font-semibold">{fmt(normal.fluxTresorerie.fluxInvestissement)}</span></div>
                  <div className="flex justify-between"><span>Flux de financement</span><span className="font-semibold">{fmt(normal.fluxTresorerie.fluxFinancement)}</span></div>
                  <div className="flex justify-between border-t border-surface-border pt-2 font-bold text-primary"><span>Trésorerie de clôture</span><span>{fmt(normal.fluxTresorerie.tresorerieCloture)}</span></div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-surface-border bg-surface p-5">
            <h2 className="mb-4 font-bold text-primary">Système Minimal de Trésorerie (SMT) — Recettes & Dépenses</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-semibold text-success">Encaissements / Recettes</h3>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-surface-border">
                    {smt.recettes.map((r) => (
                      <tr key={r.categorie}><td className="py-2">{r.categorie}</td><td className="py-2 text-right font-semibold">{fmt(r.montant)}</td></tr>
                    ))}
                    <tr className="font-bold bg-sidebar"><td className="py-2">TOTAL RECETTES</td><td className="py-2 text-right text-success">{fmt(smt.totalRecettes)}</td></tr>
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold text-danger">Décaissements / Dépenses</h3>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-surface-border">
                    {smt.depenses.map((d) => (
                      <tr key={d.categorie}><td className="py-2">{d.categorie}</td><td className="py-2 text-right font-semibold">{fmt(d.montant)}</td></tr>
                    ))}
                    <tr className="font-bold bg-sidebar"><td className="py-2">TOTAL DÉPENSES</td><td className="py-2 text-right text-danger">{fmt(smt.totalDepenses)}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-6 grid gap-4 border-t border-surface-border pt-4 sm:grid-cols-3 text-sm">
              <div>Solde d’ouverture : <span className="font-bold">{fmt(smt.soldeOuverture)}</span></div>
              <div>Variation nette : <span className="font-bold">{fmt(smt.variation)}</span></div>
              <div>Trésorerie de clôture : <span className="font-bold text-primary">{fmt(smt.soldeCloture)}</span></div>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (mode === 'investissements') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Investissements & Immobilisations</h1>
        <form onSubmit={addInvestissement} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-5">
            <input value={invCode} onChange={(e) => setInvCode(e.target.value)} placeholder="Code immo" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={invDes} onChange={(e) => setInvDes(e.target.value)} placeholder="Désignation *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={invCat} onChange={(e) => setInvCat(e.target.value as Investissement['categorie'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="equipement_projet">Équipement projet</option>
              <option value="materiel_informatique">Matériel informatique</option>
              <option value="materiel_transport">Matériel transport</option>
              <option value="mobilier">Mobilier</option>
              <option value="batiment">Bâtiment</option>
              <option value="terrain">Terrain</option>
            </select>
            <input type="number" value={invVal} onChange={(e) => setInvVal(e.target.value)} placeholder="Valeur d’origine" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={invDuree} onChange={(e) => setInvDuree(e.target.value)} placeholder="Durée amort. (ans)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> Enregistrer
            </button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Désignation</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3 text-right">Valeur d’origine</th>
                <th className="px-4 py-3 text-right">Amort. cumulé</th>
                <th className="px-4 py-3 text-right">VNC</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.investissements.map((i) => (
                <tr key={i.id}>
                  <td className="px-4 py-3 font-mono text-primary font-semibold">{i.code_immo}</td>
                  <td className="px-4 py-3 font-medium">{i.designation}</td>
                  <td className="px-4 py-3">{i.categorie}</td>
                  <td className="px-4 py-3 text-right">{fmt(i.valeur_origine)}</td>
                  <td className="px-4 py-3 text-right">{fmt(i.amortissement_cumule)}</td>
                  <td className="px-4 py-3 text-right font-bold">{fmt(Math.max(0, i.valeur_origine - i.amortissement_cumule))}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => onUpdate({ ...db, investissements: db.investissements.filter((x) => x.id !== i.id) }, 'SUPPRESSION', 'investissement', i.code_immo)} className="text-danger">
                      <Trash2 className="h-4 w-4" />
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
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            <Plus className="h-4 w-4" /> Enregistrer
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
            <tr>
              <th className="px-4 py-3">Reçu N°</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Donateur</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Valeur</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {db.dotations_dons.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-mono font-semibold text-primary">{d.recu_fiscal_numero}</td>
                <td className="px-4 py-3">{d.type_apport}</td>
                <td className="px-4 py-3 font-medium">{d.donateur}</td>
                <td className="px-4 py-3">{d.description}</td>
                <td className="px-4 py-3 text-right font-bold text-success">{fmt(d.valeur_estimee)}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => onUpdate({ ...db, dotations_dons: db.dotations_dons.filter((x) => x.id !== d.id) }, 'SUPPRESSION', 'dotation_don', d.recu_fiscal_numero)} className="text-danger">
                    <Trash2 className="h-4 w-4" />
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

