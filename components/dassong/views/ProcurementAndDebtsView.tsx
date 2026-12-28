'use client'

import { useState } from 'react'
import { Plus, CheckCircle2, Trash2, Printer } from 'lucide-react'
import type { AppelOffreMarche, CreanceDette, DAssongDatabase } from '@/lib/types'
import { formatMontantEspace } from '@/lib/format'
import { imprimerBonCommandeOuMarchePDF, imprimerListeCommandesPDF, imprimerListeCreancesDettesPDF } from '@/lib/documents-pdf'

export function ProcurementAndDebtsView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'creances_dettes' | 'marches'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  // Créances & Dettes
  const [cdType, setCdType] = useState<'creance' | 'dette'>('creance')
  const [cdTiers, setCdTiers] = useState('')
  const [cdObjet, setCdObjet] = useState('')
  const [cdMontant, setCdMontant] = useState('')
  const [cdEcheance, setCdEcheance] = useState('')

  // Marchés & Appels d'offres
  const [mProc, setMProc] = useState<AppelOffreMarche['type_procedure']>('appel_offres')
  const [mObjet, setMObjet] = useState('')
  const [mBudget, setMBudget] = useState('')
  const [mAttr, setMAttr] = useState('')
  const [mMontantAttr, setMMontantAttr] = useState('')
  const [mCloture, setMCloture] = useState('')

  const addCreanceDette = (e: React.FormEvent) => {
    e.preventDefault()
    if (!cdTiers.trim() || !cdObjet.trim()) return
    const item: CreanceDette = {
      id: `cd-${Date.now()}`,
      type_ecriture: cdType,
      tiers: cdTiers.trim(),
      objet: cdObjet.trim(),
      projet_id: db.projets[0]?.id,
      date_emission: new Date().toISOString().slice(0, 10),
      date_echeance: cdEcheance || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      montant_total: Number(cdMontant || 0),
      montant_regle: 0,
      statut: 'en_cours',
    }
    onUpdate({ ...db, creances_dettes: [item, ...db.creances_dettes] }, 'CREATION', cdType, `${item.tiers} (${fmt(item.montant_total)})`)
    setCdTiers(''); setCdObjet(''); setCdMontant('')
  }

  const solderCreanceDette = (item: CreanceDette) => {
    onUpdate(
      {
        ...db,
        creances_dettes: db.creances_dettes.map((x) =>
          x.id === item.id ? { ...x, montant_regle: x.montant_total, statut: 'regle' } : x
        ),
      },
      'REGLEMENT',
      item.type_ecriture,
      `${item.tiers} — ${item.objet} soldé`
    )
  }

  const addMarche = (e: React.FormEvent) => {
    e.preventDefault()
    if (!mObjet.trim()) return
    const prefix = mProc === 'bon_commande' ? 'BC' : mProc === 'demande_cotation' ? 'DC' : 'AO'
    const item: AppelOffreMarche = {
      id: `mar-${Date.now()}`,
      reference: `${prefix}-${db.organisation.exercice_courant}-${String(db.marches_commandes.length + 1).padStart(3, '0')}`,
      type_procedure: mProc,
      objet: mObjet.trim(),
      projet_id: db.projets[0]?.id,
      date_publication: new Date().toISOString().slice(0, 10),
      date_cloture: mCloture || new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      budget_estime: Number(mBudget || 0),
      attributaire: mAttr.trim(),
      montant_attribue: Number(mMontantAttr || 0),
      statut: mAttr.trim() ? 'attribue' : 'ouvert',
    }
    onUpdate({ ...db, marches_commandes: [item, ...db.marches_commandes] }, 'CREATION', 'marche_commande', `${item.reference} — ${item.objet}`)
    setMObjet(''); setMBudget(''); setMAttr(''); setMMontantAttr('')
  }

  if (mode === 'creances_dettes') {
    const totalCreances = db.creances_dettes.filter((x) => x.type_ecriture === 'creance').reduce((s, x) => s + (x.montant_total - x.montant_regle), 0)
    const totalDettes = db.creances_dettes.filter((x) => x.type_ecriture === 'dette').reduce((s, x) => s + (x.montant_total - x.montant_regle), 0)

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Suivi des Créances & Dettes</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-lg bg-accent-clair px-3 py-1.5 font-semibold text-primary">Créances à recouvrer : {fmt(totalCreances)}</span>
            <span className="rounded-lg bg-warning/15 px-3 py-1.5 font-semibold text-secondary">Dettes à payer : {fmt(totalDettes)}</span>
            <button
              onClick={() => imprimerListeCreancesDettesPDF(db)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Printer className="h-4 w-4" /> Imprimer état (PDF)
            </button>
          </div>
        </div>

        <form onSubmit={addCreanceDette} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <select value={cdType} onChange={(e) => setCdType(e.target.value as 'creance' | 'dette')} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="creance">Créance (À recevoir)</option>
              <option value="dette">Dette (À payer)</option>
            </select>
            <input value={cdTiers} onChange={(e) => setCdTiers(e.target.value)} placeholder="Tiers / Bailleur / Fournisseur *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={cdObjet} onChange={(e) => setCdObjet(e.target.value)} placeholder="Objet *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <input type="number" value={cdMontant} onChange={(e) => setCdMontant(e.target.value)} placeholder="Montant (FCFA) *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="date" value={cdEcheance} onChange={(e) => setCdEcheance(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> Enregistrer
            </button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Nature</th>
                <th className="px-4 py-3">Tiers</th>
                <th className="px-4 py-3">Objet</th>
                <th className="px-4 py-3">Échéance</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Reste</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.creances_dettes.map((c) => {
                const reste = Math.max(0, c.montant_total - c.montant_regle)
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.type_ecriture === 'creance' ? 'bg-accent-clair text-primary' : 'bg-warning/15 text-secondary'}`}>
                        {c.type_ecriture === 'creance' ? 'Créance' : 'Dette'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">{c.tiers}</td>
                    <td className="px-4 py-3">{c.objet}</td>
                    <td className="px-4 py-3 text-xs">{c.date_echeance}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{fmt(c.montant_total)}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">{fmt(reste)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {reste > 0 && (
                          <button onClick={() => solderCreanceDette(c)} className="inline-flex items-center gap-1 rounded bg-success px-2.5 py-1 text-xs font-medium text-white">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Solder
                          </button>
                        )}
                        <button onClick={() => onUpdate({ ...db, creances_dettes: db.creances_dettes.filter((x) => x.id !== c.id) }, 'SUPPRESSION', 'creance_dette', c.objet)} className="text-danger">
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Commandes, Appels d’Offres & Marchés</h1>
        <button
          onClick={() => imprimerListeCommandesPDF(db)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Printer className="h-4 w-4" /> Imprimer liste (PDF)
        </button>
      </div>
      <form onSubmit={addMarche} className="rounded-xl border border-surface-border bg-surface p-4">
        <div className="grid gap-3 sm:grid-cols-6">
          <select value={mProc} onChange={(e) => setMProc(e.target.value as AppelOffreMarche['type_procedure'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            <option value="appel_offres">Appel d’offres</option>
            <option value="demande_cotation">Demande de cotation</option>
            <option value="bon_commande">Bon de commande</option>
            <option value="gre_a_gre">Gré à gré</option>
          </select>
          <input value={mObjet} onChange={(e) => setMObjet(e.target.value)} placeholder="Objet du marché / commande *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          <input type="number" value={mBudget} onChange={(e) => setMBudget(e.target.value)} placeholder="Budget estimé" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input value={mAttr} onChange={(e) => setMAttr(e.target.value)} placeholder="Fournisseur attributaire" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input type="number" value={mMontantAttr} onChange={(e) => setMMontantAttr(e.target.value)} placeholder="Montant attribué" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input type="date" value={mCloture} onChange={(e) => setMCloture(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            <Plus className="h-4 w-4" /> Enregistrer
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
            <tr>
              <th className="px-4 py-3">Réf.</th>
              <th className="px-4 py-3">Procédure</th>
              <th className="px-4 py-3">Objet</th>
              <th className="px-4 py-3">Attributaire</th>
              <th className="px-4 py-3 text-right">Budget / Attribué</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {db.marches_commandes.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3 font-mono font-semibold text-primary">{m.reference}</td>
                <td className="px-4 py-3 text-xs">{m.type_procedure.replace('_', ' ')}</td>
                <td className="px-4 py-3 font-medium">{m.objet} <span className="block text-xs text-foreground-muted">Clôture : {m.date_cloture}</span></td>
                <td className="px-4 py-3">{m.attributaire || '—'}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(m.montant_attribue || m.budget_estime)}</td>
                <td className="px-4 py-3">
                  <select
                    value={m.statut}
                    onChange={(e) => {
                      const st = e.target.value as AppelOffreMarche['statut']
                      onUpdate({ ...db, marches_commandes: db.marches_commandes.map((x) => (x.id === m.id ? { ...x, statut: st } : x)) }, 'STATUT', 'marche_commande', `${m.reference} -> ${st}`)
                    }}
                    className="rounded border border-surface-border px-2 py-1 text-xs"
                  >
                    <option value="ouvert">Ouvert</option>
                    <option value="evaluation">En évaluation</option>
                    <option value="attribue">Attribué</option>
                    <option value="commande_emise">Commande émise</option>
                    <option value="livre">Livré / Réceptionné</option>
                    <option value="annule">Annulé</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button onClick={() => imprimerBonCommandeOuMarchePDF(db, m)} title="Imprimer PDF" className="text-primary hover:opacity-75">
                      <Printer className="h-4 w-4" />
                    </button>
                    <button onClick={() => onUpdate({ ...db, marches_commandes: db.marches_commandes.filter((x) => x.id !== m.id) }, 'SUPPRESSION', 'marche_commande', m.reference)} className="text-danger">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

