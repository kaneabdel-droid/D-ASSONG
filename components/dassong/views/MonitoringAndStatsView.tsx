'use client'

import { useState } from 'react'
import { Download, Plus, Trash2 } from 'lucide-react'
import type { DAssongDatabase, IndicateurSuiviEval } from '@/lib/types'
import { formatMontantEspace, formatNombreEspace } from '@/lib/format'
import { exporterRapportActivitesEtFinancierPDF } from '@/lib/reports-pdf'

export function MonitoringAndStatsView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'suivi_eval' | 'ratios_stats'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  // S&E form
  const [indCode, setIndCode] = useState('')
  const [indIntitule, setIndIntitule] = useState('')
  const [indProjet, setIndProjet] = useState(db.projets[0]?.id || '')
  const [indUnite, setIndUnite] = useState('unités')
  const [indCible, setIndCible] = useState('')
  const [indAtteint, setIndAtteint] = useState('')
  const [indSource, setIndSource] = useState('')
  const [indResp, setIndResp] = useState('')

  const addIndicateur = (e: React.FormEvent) => {
    e.preventDefault()
    if (!indIntitule.trim()) return
    const item: IndicateurSuiviEval = {
      id: `ind-${Date.now()}`,
      projet_id: indProjet,
      code: indCode.trim() || `IND-${String(db.indicateurs_se.length + 1).padStart(2, '0')}`,
      intitule: indIntitule.trim(),
      unite: indUnite.trim() || 'unités',
      valeur_reference: 0,
      valeur_cible: Number(indCible || 100),
      valeur_atteinte: Number(indAtteint || 0),
      source_verification: indSource.trim() || 'Rapport d’activité',
      responsable: indResp.trim() || 'Chef de projet',
    }
    onUpdate({ ...db, indicateurs_se: [item, ...db.indicateurs_se] }, 'CREATION', 'indicateur_se', `${item.code} — ${item.intitule}`)
    setIndCode(''); setIndIntitule(''); setIndCible(''); setIndAtteint(''); setIndSource('')
  }

  if (mode === 'suivi_eval') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Suivi & Évaluation (S&E) des Activités et Programmes</h1>
        <form onSubmit={addIndicateur} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <input value={indCode} onChange={(e) => setIndCode(e.target.value)} placeholder="Code (ex: IND-03)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={indIntitule} onChange={(e) => setIndIntitule(e.target.value)} placeholder="Intitulé de l’indicateur *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={indProjet} onChange={(e) => setIndProjet(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {db.projets.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
            </select>
            <input value={indUnite} onChange={(e) => setIndUnite(e.target.value)} placeholder="Unité" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={indCible} onChange={(e) => setIndCible(e.target.value)} placeholder="Valeur cible *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={indAtteint} onChange={(e) => setIndAtteint(e.target.value)} placeholder="Valeur atteinte" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={indSource} onChange={(e) => setIndSource(e.target.value)} placeholder="Source de vérification" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <input value={indResp} onChange={(e) => setIndResp(e.target.value)} placeholder="Responsable" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> Ajouter indicateur
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {db.indicateurs_se.map((ind) => {
            const pct = ind.valeur_cible > 0 ? Math.min(100, Math.round((ind.valeur_atteinte / ind.valeur_cible) * 100)) : 0
            return (
              <div key={ind.id} className="rounded-xl border border-surface-border bg-surface p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-primary">{ind.code}</span>
                    <span className="ml-2 font-semibold">{ind.intitule}</span>
                    <span className="block text-xs text-foreground-muted">Source : {ind.source_verification} · Responsable : {ind.responsable}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={ind.valeur_atteinte}
                      onChange={(e) => {
                        const val = Number(e.target.value || 0)
                        onUpdate({ ...db, indicateurs_se: db.indicateurs_se.map((x) => (x.id === ind.id ? { ...x, valeur_atteinte: val } : x)) }, 'MISE_A_JOUR', 'indicateur_se', `${ind.code}: ${val}/${ind.valeur_cible}`)
                      }}
                      className="w-20 rounded border border-surface-border px-2 py-1 text-right text-sm font-bold"
                    />
                    <span className="text-xs text-foreground-muted">/ {ind.valeur_cible} {ind.unite} ({pct}%)</span>
                    <button onClick={() => onUpdate({ ...db, indicateurs_se: db.indicateurs_se.filter((x) => x.id !== ind.id) }, 'SUPPRESSION', 'indicateur_se', ind.code)} className="text-danger">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                  <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Ratios financiers & Statistiques complètes
  const totalTreso = db.comptes_tresorerie.reduce((s, c) => s + c.solde_actuel, 0)
  const totalSubRecues = db.subventions.reduce((s, x) => s + x.montant_recu, 0)
  const totalDons = db.dotations_dons.reduce((s, x) => s + x.valeur_estimee, 0)
  const totalRessources = totalSubRecues + totalDons
  const totalBudgetPrevu = db.lignes_budgetaires.reduce((s, x) => s + x.montant_prevu, 0)
  const totalBudgetDecaisse = db.lignes_budgetaires.reduce((s, x) => s + x.montant_decaisse, 0)
  const depensesProgramme = db.lignes_budgetaires.filter((l) => l.categorie !== 'fonctionnement').reduce((s, l) => s + l.montant_decaisse, 0)
  const dettesCourtTerme = db.creances_dettes.filter((x) => x.type_ecriture === 'dette').reduce((s, x) => s + Math.max(0, x.montant_total - x.montant_regle), 0)
  const creancesCourtTerme = db.creances_dettes.filter((x) => x.type_ecriture === 'creance').reduce((s, x) => s + Math.max(0, x.montant_total - x.montant_regle), 0)

  const ratioDependanceBailleurs = totalRessources > 0 ? Math.round((totalSubRecues / totalRessources) * 100) : 0
  const ratioAutonomie = totalRessources > 0 ? Math.round((totalDons / totalRessources) * 100) : 0
  const ratioLiquidite = dettesCourtTerme > 0 ? ((totalTreso + creancesCourtTerme) / dettesCourtTerme).toFixed(2) : '∞'
  const ratioEfficienceProgramme = totalBudgetDecaisse > 0 ? Math.round((depensesProgramme / totalBudgetDecaisse) * 100) : 100
  const tauxAbsorption = totalBudgetPrevu > 0 ? Math.round((totalBudgetDecaisse / totalBudgetPrevu) * 100) : 0

  const actParType = new Map<string, number>()
  for (const a of db.activites) actParType.set(a.type_activite, (actParType.get(a.type_activite) || 0) + 1)

  const benParGenre = {
    F: db.beneficiaires.filter((b) => b.genre === 'F').length,
    M: db.beneficiaires.filter((b) => b.genre === 'M').length,
    Mixte: db.beneficiaires.filter((b) => b.genre === 'Mixte').length,
  }

  const depensesParCat = new Map<string, number>()
  for (const l of db.lignes_budgetaires) depensesParCat.set(l.categorie, (depensesParCat.get(l.categorie) || 0) + l.montant_decaisse)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Ratios Financiers & Statistiques Complètes</h1>
          <p className="text-sm text-foreground-muted">Analyse financière ONG (liquidité, dépendance bailleurs, efficience) et statistiques opérationnelles.</p>
        </div>
        <button
          onClick={() => exporterRapportActivitesEtFinancierPDF(db)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Download className="h-4 w-4" /> Rapport Complet PDF
        </button>
      </div>

      {/* Ratios financiers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="text-xs uppercase text-foreground-muted">Liquidité Générale</div>
          <div className="mt-2 text-2xl font-extrabold text-primary">{ratioLiquidite}</div>
          <div className="text-[11px] text-foreground-muted">(Trésorerie + Créances) / Dettes</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="text-xs uppercase text-foreground-muted">Efficience Programme</div>
          <div className="mt-2 text-2xl font-extrabold text-success">{ratioEfficienceProgramme}%</div>
          <div className="text-[11px] text-foreground-muted">Part affectée aux programmes terrain</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="text-xs uppercase text-foreground-muted">Absorption Budgétaire</div>
          <div className="mt-2 text-2xl font-extrabold text-primary">{tauxAbsorption}%</div>
          <div className="text-[11px] text-foreground-muted">{fmt(totalBudgetDecaisse)} / {fmt(totalBudgetPrevu)}</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="text-xs uppercase text-foreground-muted">Dépendance Bailleurs</div>
          <div className="mt-2 text-2xl font-extrabold text-secondary">{ratioDependanceBailleurs}%</div>
          <div className="text-[11px] text-foreground-muted">Subventions / Total ressources</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="text-xs uppercase text-foreground-muted">Autonomie (Dons/Propres)</div>
          <div className="mt-2 text-2xl font-extrabold">{ratioAutonomie}%</div>
          <div className="text-[11px] text-foreground-muted">{fmt(totalDons)} mobilisés</div>
        </div>
      </div>

      {/* Statistiques détaillées */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-3">
          <h2 className="font-bold text-primary">Statistiques des Ressources & Dépenses</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Subventions encaissées</span><strong className="tabular-nums text-success">{fmt(totalSubRecues)}</strong></div>
            <div className="flex justify-between"><span>Dotations & Dons reçus</span><strong className="tabular-nums text-success">{fmt(totalDons)}</strong></div>
            <div className="flex justify-between border-t border-surface-border pt-2"><span>Total Ressources Mobilisées</span><strong className="tabular-nums">{fmt(totalRessources)}</strong></div>
          </div>
          <h3 className="pt-2 text-xs font-semibold uppercase text-foreground-muted">Dépenses par catégorie budgétaire</h3>
          <div className="space-y-2">
            {Array.from(depensesParCat.entries()).map(([cat, val]) => {
              const pct = totalBudgetDecaisse > 0 ? Math.round((val / totalBudgetDecaisse) * 100) : 0
              return (
                <div key={cat} className="space-y-1 text-xs">
                  <div className="flex justify-between"><span className="capitalize">{cat.replace('_', ' ')}</span><span className="font-semibold">{fmt(val)} ({pct}%)</span></div>
                  <div className="h-2 rounded-full bg-background overflow-hidden"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
          <h2 className="font-bold text-primary">Statistiques Activités & Bénéficiaires</h2>
          <div>
            <h3 className="text-xs font-semibold uppercase text-foreground-muted mb-2">Répartition des Activités ({db.activites.length})</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Array.from(actParType.entries()).map(([type, count]) => (
                <div key={type} className="flex justify-between rounded-lg bg-background px-3 py-2">
                  <span className="capitalize">{type}</span><strong>{formatNombreEspace(count)}</strong>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase text-foreground-muted mb-2">Bénéficiaires par Genre ({db.beneficiaires.length})</h3>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-accent-clair/50 p-3 text-center"><div className="text-lg font-bold text-primary">{benParGenre.F}</div><div>Femmes / Grp. F</div></div>
              <div className="rounded-lg bg-background p-3 text-center"><div className="text-lg font-bold">{benParGenre.M}</div><div>Hommes</div></div>
              <div className="rounded-lg bg-background p-3 text-center"><div className="text-lg font-bold">{benParGenre.Mixte}</div><div>Mixte</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

