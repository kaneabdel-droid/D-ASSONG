'use client'

import { useState } from 'react'
import { Download, Pencil, Plus, Trash2 } from 'lucide-react'
import type { DAssongDatabase, IndicateurSuiviEval, TrancheAge } from '@/lib/types'
import { formatMontantEspace, formatNombreEspace } from '@/lib/format'
import { exporterRapportActivitesEtFinancierPDF } from '@/lib/reports-pdf'
import {
  calculerTrancheAge,
  imprimerRapportBailleurPDF,
  imprimerRapportBeneficiairePDF,
  imprimerRapportSuiviEvalPDF,
} from '@/lib/documents-pdf'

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
  const [editIndId, setEditIndId] = useState<string | null>(null)
  const [indCode, setIndCode] = useState('')
  const [indIntitule, setIndIntitule] = useState('')
  const [indProjet, setIndProjet] = useState(db.projets[0]?.id || '')
  const [indUnite, setIndUnite] = useState('unités')
  const [indCible, setIndCible] = useState('')
  const [indAtteint, setIndAtteint] = useState('')
  const [indSource, setIndSource] = useState('')
  const [indResp, setIndResp] = useState('')

  // Tranches d'âge dynamiques
  const [taLabel, setTaLabel] = useState('')
  const [taMin, setTaMin] = useState('')
  const [taMax, setTaMax] = useState('')

  const saveIndicateur = (e: React.FormEvent) => {
    e.preventDefault()
    if (!indIntitule.trim()) return
    if (editIndId) {
      onUpdate(
        {
          ...db,
          indicateurs_se: db.indicateurs_se.map((i) =>
            i.id === editIndId
              ? {
                  ...i,
                  code: indCode.trim() || i.code,
                  intitule: indIntitule.trim(),
                  projet_id: indProjet,
                  unite: indUnite.trim() || 'unités',
                  valeur_cible: Number(indCible || 100),
                  valeur_atteinte: Number(indAtteint || 0),
                  source_verification: indSource.trim(),
                  responsable: indResp.trim(),
                }
              : i
          ),
        },
        'MODIFICATION',
        'indicateur_se',
        indIntitule.trim()
      )
      setEditIndId(null)
    } else {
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
    }
    setIndCode(''); setIndIntitule(''); setIndCible(''); setIndAtteint(''); setIndSource(''); setIndResp('')
  }

  const addTrancheAge = (e: React.FormEvent) => {
    e.preventDefault()
    if (!taLabel.trim() || taMin === '') return
    const item: TrancheAge = {
      id: `ta-${Date.now()}`,
      label: taLabel.trim(),
      min: Number(taMin),
      max: taMax !== '' ? Number(taMax) : null,
    }
    onUpdate({ ...db, tranches_age: [...db.tranches_age, item] }, 'CREATION', 'tranche_age', item.label)
    setTaLabel(''); setTaMin(''); setTaMax('')
  }

  if (mode === 'suivi_eval') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Suivi & Évaluation (S&E) des Activités et Programmes</h1>
          <button onClick={() => imprimerRapportSuiviEvalPDF(db)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <Download className="h-4 w-4" /> Rapport Suivi-Évaluation (PDF)
          </button>
        </div>

        <form onSubmit={saveIndicateur} className="rounded-xl border border-surface-border bg-surface p-4">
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
              <Plus className="h-4 w-4" /> {editIndId ? 'Mettre à jour' : 'Ajouter indicateur'}
            </button>
            {editIndId && (
              <button type="button" onClick={() => { setEditIndId(null); setIndIntitule('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                Annuler
              </button>
            )}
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
                    <button
                      onClick={() => {
                        setEditIndId(ind.id); setIndCode(ind.code); setIndIntitule(ind.intitule); setIndProjet(ind.projet_id || '');
                        setIndUnite(ind.unite); setIndCible(String(ind.valeur_cible)); setIndAtteint(String(ind.valeur_atteinte));
                        setIndSource(ind.source_verification); setIndResp(ind.responsable)
                      }}
                      className="text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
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

  // KPIs ONG complets
  const totalTreso = db.comptes_tresorerie.reduce((s, c) => s + c.solde_actuel, 0)
  const totalSubAccordees = db.subventions.reduce((s, x) => s + x.montant_accorde, 0)
  const totalSubRecues = db.subventions.reduce((s, x) => s + x.montant_recu, 0)
  const totalDons = db.dotations_dons.reduce((s, x) => s + x.valeur_estimee, 0)
  const totalCotisationsPayees = db.cotisations.reduce((s, c) => s + c.montant_paye, 0)
  const totalCotisationsDues = db.cotisations.reduce((s, c) => s + c.montant_du, 0)
  const totalRessources = totalSubRecues + totalDons + totalCotisationsPayees
  const totalBudgetPrevu = db.lignes_budgetaires.reduce((s, x) => s + x.montant_prevu, 0)
  const totalBudgetDecaisse = db.lignes_budgetaires.reduce((s, x) => s + x.montant_decaisse, 0)
  const depensesProgramme = db.lignes_budgetaires.filter((l) => l.categorie !== 'fonctionnement').reduce((s, l) => s + l.montant_decaisse, 0)
  const dettesCourtTerme = db.creances_dettes.filter((x) => x.type_ecriture === 'dette').reduce((s, x) => s + Math.max(0, x.montant_total - x.montant_regle), 0)
  const creancesCourtTerme = db.creances_dettes.filter((x) => x.type_ecriture === 'creance').reduce((s, x) => s + Math.max(0, x.montant_total - x.montant_regle), 0)

  const ratioDependanceBailleurs = totalRessources > 0 ? Math.round((totalSubRecues / totalRessources) * 100) : 0
  const ratioAutonomie = totalRessources > 0 ? Math.round(((totalDons + totalCotisationsPayees) / totalRessources) * 100) : 0
  const ratioLiquidite = dettesCourtTerme > 0 ? ((totalTreso + creancesCourtTerme) / dettesCourtTerme).toFixed(2) : '∞'
  const ratioEfficienceProgramme = totalBudgetDecaisse > 0 ? Math.round((depensesProgramme / totalBudgetDecaisse) * 100) : 100
  const tauxAbsorption = totalBudgetPrevu > 0 ? Math.round((totalBudgetDecaisse / totalBudgetPrevu) * 100) : 0
  const tauxDecaissementSub = totalSubAccordees > 0 ? Math.round((totalSubRecues / totalSubAccordees) * 100) : 0
  const coutMoyenBeneficiaire = db.beneficiaires.length > 0 ? Math.round(totalBudgetDecaisse / db.beneficiaires.length) : 0
  const tauxRealisationAct = db.activites.length > 0 ? Math.round((db.activites.filter((a) => a.statut === 'realisee').length / db.activites.length) * 100) : 0
  const tauxAtteinteSE = db.indicateurs_se.length > 0
    ? Math.round(db.indicateurs_se.reduce((s, i) => s + (i.valeur_cible > 0 ? Math.min(100, (i.valeur_atteinte / i.valeur_cible) * 100) : 0), 0) / db.indicateurs_se.length)
    : 0
  const tauxRecouvrementCot = totalCotisationsDues > 0 ? Math.round((totalCotisationsPayees / totalCotisationsDues) * 100) : 0

  // Tranches d'âge dynamiques
  const benParTranche = db.tranches_age.map((t) => ({
    ...t,
    count: db.beneficiaires.filter((b) => b.age != null && b.age >= t.min && (t.max === null || b.age <= t.max)).length,
  }))
  const nonRenseigneAge = db.beneficiaires.filter((b) => b.age == null).length

  // Évolution mensuelle Encaissements vs Décaissements
  const moisMap = new Map<string, { enc: number; dec: number }>()
  for (const m of db.mouvements_tresorerie) {
    const mois = m.date_operation.slice(0, 7)
    const cur = moisMap.get(mois) || { enc: 0, dec: 0 }
    if (m.type_mouvement === 'encaissement') cur.enc += m.montant
    else cur.dec += m.montant
    moisMap.set(mois, cur)
  }
  const evolutionMensuelle = Array.from(moisMap.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  const maxFlux = Math.max(1, ...evolutionMensuelle.flatMap(([, v]) => [v.enc, v.dec]))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Ratios Financiers, KPI ONG & Statistiques</h1>
          <p className="text-sm text-foreground-muted">Indicateurs de performance ONG, graphiques comparatifs, tranches d’âge dynamiques et rapports dédiés.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => imprimerRapportBeneficiairePDF(db)} className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs font-semibold hover:bg-sidebar">
            <Download className="h-3.5 w-3.5" /> Rapport Bénéficiaires
          </button>
          <button onClick={() => imprimerRapportBailleurPDF(db)} className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs font-semibold hover:bg-sidebar">
            <Download className="h-3.5 w-3.5" /> Rapport Bailleurs
          </button>
          <button onClick={() => imprimerRapportSuiviEvalPDF(db)} className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs font-semibold hover:bg-sidebar">
            <Download className="h-3.5 w-3.5" /> Rapport Suivi (S&E)
          </button>
          <button onClick={() => exporterRapportActivitesEtFinancierPDF(db)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
            <Download className="h-3.5 w-3.5" /> Rapport Global PDF
          </button>
        </div>
      </div>

      {/* 10 KPIs ONG */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Liquidité Générale', val: ratioLiquidite, sub: '(Treso + Créances) / Dettes' },
          { label: 'Efficience Programme', val: `${ratioEfficienceProgramme}%`, sub: 'Dépenses terrain / Total' },
          { label: 'Absorption Budgétaire', val: `${tauxAbsorption}%`, sub: `${fmt(totalBudgetDecaisse)}` },
          { label: 'Décaissement Bailleurs', val: `${tauxDecaissementSub}%`, sub: `${fmt(totalSubRecues)} reçus` },
          { label: 'Dépendance Bailleurs', val: `${ratioDependanceBailleurs}%`, sub: `Autonomie : ${ratioAutonomie}%` },
          { label: 'Coût / Bénéficiaire', val: fmt(coutMoyenBeneficiaire), sub: `${db.beneficiaires.length} bénéficiaires` },
          { label: 'Réalisation Activités', val: `${tauxRealisationAct}%`, sub: `${db.activites.length} activités` },
          { label: 'Atteinte Objectifs S&E', val: `${tauxAtteinteSE}%`, sub: `${db.indicateurs_se.length} indicateurs` },
          { label: 'Recouvrement Cotisations', val: `${tauxRecouvrementCot}%`, sub: `${db.adherents.length} adhérents` },
          { label: 'Ressources Mobilisées', val: fmt(totalRessources), sub: 'Subventions + Dons + Cotis.' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-surface-border bg-surface p-3.5">
            <div className="text-[11px] font-semibold uppercase text-foreground-muted">{k.label}</div>
            <div className="mt-1 text-xl font-extrabold text-primary tabular-nums">{k.val}</div>
            <div className="text-[11px] text-foreground-muted truncate">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Graphiques comparatifs et d'évolution */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
          <h2 className="font-bold text-primary">Évolution Mensuelle : Encaissements vs Décaissements</h2>
          <div className="space-y-3">
            {evolutionMensuelle.map(([mois, v]) => (
              <div key={mois} className="space-y-1 text-xs">
                <div className="flex justify-between font-medium">
                  <span>{mois}</span>
                  <span className="tabular-nums text-foreground-muted">+{fmt(v.enc)} / -{fmt(v.dec)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-3 rounded bg-background overflow-hidden"><div className="h-full bg-success" style={{ width: `${Math.round((v.enc / maxFlux) * 100)}%` }} /></div>
                  <div className="h-3 rounded bg-background overflow-hidden"><div className="h-full bg-danger" style={{ width: `${Math.round((v.dec / maxFlux) * 100)}%` }} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
          <h2 className="font-bold text-primary">Comparatif Budget Prévu vs Décaissé par Projet</h2>
          <div className="space-y-3">
            {db.projets.map((p) => {
              const lignes = db.lignes_budgetaires.filter((l) => l.projet_id === p.id)
              const prev = lignes.reduce((s, l) => s + l.montant_prevu, 0)
              const dec = lignes.reduce((s, l) => s + l.montant_decaisse, 0)
              const pct = prev > 0 ? Math.min(100, Math.round((dec / prev) * 100)) : 0
              return (
                <div key={p.id} className="space-y-1 text-xs">
                  <div className="flex justify-between"><span className="font-semibold">{p.code} — {p.nom}</span><span>{pct}% ({fmt(dec)} / {fmt(prev)})</span></div>
                  <div className="h-3 rounded-full bg-background overflow-hidden"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Tranches d'âge dynamiques + Statistiques Genre/Âge */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
          <h2 className="font-bold text-primary">Définition Dynamique des Tranches d’Âge</h2>
          <form onSubmit={addTrancheAge} className="grid gap-2 sm:grid-cols-4">
            <input value={taLabel} onChange={(e) => setTaLabel(e.target.value)} placeholder="Libellé (ex: 18-30 ans)" required className="rounded-lg border border-surface-border px-3 py-1.5 text-xs sm:col-span-2" />
            <input type="number" value={taMin} onChange={(e) => setTaMin(e.target.value)} placeholder="Âge min *" required className="rounded-lg border border-surface-border px-3 py-1.5 text-xs" />
            <input type="number" value={taMax} onChange={(e) => setTaMax(e.target.value)} placeholder="Âge max (vide = +)" className="rounded-lg border border-surface-border px-3 py-1.5 text-xs" />
            <button className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground sm:col-span-4">
              + Ajouter une tranche d’âge
            </button>
          </form>
          <div className="divide-y divide-surface-border text-xs">
            {db.tranches_age.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2">
                <span><strong>{t.label}</strong> ({t.min} à {t.max ?? '+'} ans)</span>
                <button onClick={() => onUpdate({ ...db, tranches_age: db.tranches_age.filter((x) => x.id !== t.id) }, 'SUPPRESSION', 'tranche_age', t.label)} className="text-danger">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
          <h2 className="font-bold text-primary">Statistiques Bénéficiaires par Âge & Genre</h2>
          <div className="space-y-2 text-xs">
            {benParTranche.map((t) => {
              const pct = db.beneficiaires.length > 0 ? Math.round((t.count / db.beneficiaires.length) * 100) : 0
              return (
                <div key={t.id} className="space-y-1">
                  <div className="flex justify-between"><span>{t.label}</span><strong>{formatNombreEspace(t.count)} ({pct}%)</strong></div>
                  <div className="h-2.5 rounded-full bg-background overflow-hidden"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
                </div>
              )
            })}
            {nonRenseigneAge > 0 && (
              <div className="text-foreground-muted">Âge non renseigné : {nonRenseigneAge}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
