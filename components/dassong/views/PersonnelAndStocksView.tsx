'use client'

import { useState } from 'react'
import { Plus, Trash2, AlertTriangle, ArrowDownCircle, ArrowUpCircle } from 'lucide-react'
import type { ArticleStock, DAssongDatabase, PersonnelMembre } from '@/lib/types'
import { formatMontantEspace, formatNombreEspace } from '@/lib/format'

export function PersonnelAndStocksView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'personnel' | 'stocks'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  // Personnel
  const [pNom, setPNom] = useState('')
  const [pPoste, setPPoste] = useState('')
  const [pDept, setPDept] = useState('Programmes & Terrain')
  const [pContrat, setPContrat] = useState<PersonnelMembre['type_contrat']>('CDI')
  const [pSalaire, setPSalaire] = useState('')
  const [pTel, setPTel] = useState('')

  // Stocks
  const [sCode, setSCode] = useState('')
  const [sDes, setSDes] = useState('')
  const [sCat, setSCat] = useState<ArticleStock['categorie']>('kits_beneficiaires')
  const [sUnite, setSUnite] = useState('unité')
  const [sQte, setSQte] = useState('')
  const [sSeuil, setSSeuil] = useState('5')
  const [sCout, setSCout] = useState('')
  const [sMagasin, setSMagasin] = useState('Magasin Central')

  const addPersonnel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!pNom.trim()) return
    const item: PersonnelMembre = {
      id: `pers-${Date.now()}`,
      matricule: `ONG-${String(db.personnel.length + 1).padStart(3, '0')}`,
      nom_complet: pNom.trim(),
      poste: pPoste.trim() || 'Chargé de mission',
      departement: pDept,
      type_contrat: pContrat,
      date_embauche: new Date().toISOString().slice(0, 10),
      salaire_brut: Number(pSalaire || 0),
      telephone: pTel.trim(),
      statut: 'actif',
    }
    onUpdate({ ...db, personnel: [item, ...db.personnel] }, 'CREATION', 'personnel', `${item.matricule} — ${item.nom_complet}`)
    setPNom(''); setPPoste(''); setPSalaire(''); setPTel('')
  }

  const addStock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!sDes.trim()) return
    const item: ArticleStock = {
      id: `stk-${Date.now()}`,
      code: sCode.trim() || `STK-${db.stocks.length + 1}`,
      designation: sDes.trim(),
      categorie: sCat,
      unite: sUnite.trim() || 'unité',
      quantite_stock: Number(sQte || 0),
      seuil_alerte: Number(sSeuil || 5),
      cout_unitaire: Number(sCout || 0),
      magasin: sMagasin.trim() || 'Magasin Central',
    }
    onUpdate({ ...db, stocks: [item, ...db.stocks] }, 'CREATION', 'stock', `${item.code} — ${item.designation}`)
    setSCode(''); setSDes(''); setSQte(''); setSCout('')
  }

  const ajusterStock = (art: ArticleStock, delta: number) => {
    const nextQte = Math.max(0, art.quantite_stock + delta)
    onUpdate(
      { ...db, stocks: db.stocks.map((x) => (x.id === art.id ? { ...x, quantite_stock: nextQte } : x)) },
      delta > 0 ? 'ENTREE_STOCK' : 'SORTIE_STOCK',
      'stock',
      `${art.code} (${delta > 0 ? '+' : ''}${delta} ${art.unite})`
    )
  }

  if (mode === 'personnel') {
    const masseSalariale = db.personnel.filter((p) => p.statut !== 'termine').reduce((s, p) => s + p.salaire_brut, 0)
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Gestion du Personnel (RH & Contrats)</h1>
            <p className="text-sm text-foreground-muted">Effectif actif : {db.personnel.filter((p) => p.statut === 'actif').length} · Masse salariale mensuelle : <strong>{fmt(masseSalariale)}</strong></p>
          </div>
        </div>

        <form onSubmit={addPersonnel} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <input value={pNom} onChange={(e) => setPNom(e.target.value)} placeholder="Nom complet *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <input value={pPoste} onChange={(e) => setPPoste(e.target.value)} placeholder="Poste / Fonction" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={pDept} onChange={(e) => setPDept(e.target.value)} placeholder="Département" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <select value={pContrat} onChange={(e) => setPContrat(e.target.value as PersonnelMembre['type_contrat'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="CDI">CDI</option>
              <option value="CDD">CDD</option>
              <option value="Consultant">Consultant</option>
              <option value="Volontaire">Volontaire / Bénévole</option>
              <option value="Stage">Stage</option>
            </select>
            <input type="number" value={pSalaire} onChange={(e) => setPSalaire(e.target.value)} placeholder="Salaire / Indemnité" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={pTel} onChange={(e) => setPTel(e.target.value)} placeholder="Téléphone" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> Recruter / Ajouter
            </button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Matricule</th>
                <th className="px-4 py-3">Collaborateur</th>
                <th className="px-4 py-3">Poste & Département</th>
                <th className="px-4 py-3">Contrat</th>
                <th className="px-4 py-3 text-right">Rémunération</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.personnel.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-primary">{p.matricule}</td>
                  <td className="px-4 py-3 font-medium">{p.nom_complet} <span className="block text-xs text-foreground-muted">{p.telephone}</span></td>
                  <td className="px-4 py-3">{p.poste} <span className="block text-xs text-foreground-muted">{p.departement}</span></td>
                  <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{p.type_contrat}</span></td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{fmt(p.salaire_brut)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={p.statut}
                      onChange={(e) => {
                        const st = e.target.value as PersonnelMembre['statut']
                        onUpdate({ ...db, personnel: db.personnel.map((x) => (x.id === p.id ? { ...x, statut: st } : x)) }, 'STATUT', 'personnel', `${p.matricule} -> ${st}`)
                      }}
                      className="rounded border border-surface-border px-2 py-1 text-xs"
                    >
                      <option value="actif">Actif</option>
                      <option value="conge">En congé</option>
                      <option value="termine">Fin de contrat</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => onUpdate({ ...db, personnel: db.personnel.filter((x) => x.id !== p.id) }, 'SUPPRESSION', 'personnel', p.matricule)} className="text-danger">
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

  const valeurTotale = db.stocks.reduce((s, x) => s + x.quantite_stock * x.cout_unitaire, 0)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Gestion des Stocks, Kits & Fournitures</h1>
          <p className="text-sm text-foreground-muted">Valorisation totale : <strong>{fmt(valeurTotale)}</strong> · {db.stocks.filter((s) => s.quantite_stock <= s.seuil_alerte).length} alerte(s) seuil</p>
        </div>
      </div>

      <form onSubmit={addStock} className="rounded-xl border border-surface-border bg-surface p-4">
        <div className="grid gap-3 sm:grid-cols-6">
          <input value={sCode} onChange={(e) => setSCode(e.target.value)} placeholder="Code article" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input value={sDes} onChange={(e) => setSDes(e.target.value)} placeholder="Désignation *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          <select value={sCat} onChange={(e) => setSCat(e.target.value as ArticleStock['categorie'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            <option value="kits_beneficiaires">Kits bénéficiaires</option>
            <option value="intrants">Intrants</option>
            <option value="fournitures">Fournitures bureau</option>
            <option value="medicaments">Médicaments / Santé</option>
            <option value="equipement">Petit équipement</option>
          </select>
          <input value={sUnite} onChange={(e) => setSUnite(e.target.value)} placeholder="Unité" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input type="number" value={sQte} onChange={(e) => setSQte(e.target.value)} placeholder="Qté initiale" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input type="number" value={sSeuil} onChange={(e) => setSSeuil(e.target.value)} placeholder="Seuil alerte" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input type="number" value={sCout} onChange={(e) => setSCout(e.target.value)} placeholder="Coût unitaire" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input value={sMagasin} onChange={(e) => setSMagasin(e.target.value)} placeholder="Magasin" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            <Plus className="h-4 w-4" /> Ajouter article
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Désignation</th>
              <th className="px-4 py-3">Magasin</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3 text-right">Valeur</th>
              <th className="px-4 py-3 text-right">Mouvements</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {db.stocks.map((s) => {
              const critique = s.quantite_stock <= s.seuil_alerte
              return (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-primary">{s.code}</td>
                  <td className="px-4 py-3 font-medium">
                    {s.designation}
                    {critique && (
                      <span className="ms-2 inline-flex items-center gap-1 rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-semibold text-secondary">
                        <AlertTriangle className="h-3 w-3" /> Seuil ({s.seuil_alerte})
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-foreground-muted">{s.magasin}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">{formatNombreEspace(s.quantite_stock)} {s.unite}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(s.quantite_stock * s.cout_unitaire)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => ajusterStock(s, 1)} title="Entrée +1" className="text-success hover:opacity-75"><ArrowUpCircle className="h-4 w-4" /></button>
                      <button onClick={() => ajusterStock(s, -1)} title="Sortie -1" className="text-secondary hover:opacity-75"><ArrowDownCircle className="h-4 w-4" /></button>
                      <button onClick={() => onUpdate({ ...db, stocks: db.stocks.filter((x) => x.id !== s.id) }, 'SUPPRESSION', 'stock', s.code)} className="text-danger hover:opacity-75"><Trash2 className="h-4 w-4" /></button>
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

