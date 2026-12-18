'use client'

import { Wallet, FolderKanban, HandCoins, Users, CalendarCheck, FileCheck2, ArrowUpRight, AlertCircle } from 'lucide-react'
import type { DAssongDatabase } from '@/lib/types'
import { formatMontantEspace } from '@/lib/format'

export function DashboardView({
  db,
  onNavigate,
}: {
  db: DAssongDatabase
  onNavigate: (tab: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  const totalSubAccorde = db.subventions.reduce((s, x) => s + x.montant_accorde, 0)
  const totalSubRecu = db.subventions.reduce((s, x) => s + x.montant_recu, 0)
  const totalBudgetPrevu = db.lignes_budgetaires.reduce((s, x) => s + x.montant_prevu, 0)
  const totalBudgetDecaisse = db.lignes_budgetaires.reduce((s, x) => s + x.montant_decaisse, 0)
  const tauxExecution = totalBudgetPrevu > 0 ? Math.round((totalBudgetDecaisse / totalBudgetPrevu) * 100) : 0
  const soldeTresorerie = db.comptes_tresorerie.reduce((s, x) => s + x.solde_actuel, 0)
  const demandesEnAttente = db.demandes_fonds.filter((d) => ['soumise', 'validee_technique', 'approuvee_finance'].includes(d.statut))
  const totalDons = db.dotations_dons.reduce((s, x) => s + x.valeur_estimee, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tableau de bord — {db.organisation.sigle || db.organisation.nom}</h1>
          <p className="text-sm text-foreground-muted">
            Régime comptable : <span className="font-semibold text-primary">SYCEBNL ({db.organisation.regime_sycebnl === 'normal' ? 'Système Normal' : 'Système Minimal de Trésorerie'})</span> · Exercice {db.organisation.exercice_courant}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onNavigate('demandes')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <FileCheck2 className="h-4 w-4" /> Nouvelle demande de fonds
          </button>
          <button
            onClick={() => onNavigate('sycebnl')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm font-medium hover:bg-sidebar"
          >
            États SYCEBNL <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="flex items-center justify-between text-foreground-muted">
            <span className="text-xs font-medium uppercase">Trésorerie Disponible</span>
            <Wallet className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold">{fmt(soldeTresorerie)}</div>
          <p className="mt-1 text-xs text-foreground-muted">{db.comptes_tresorerie.length} comptes actifs</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="flex items-center justify-between text-foreground-muted">
            <span className="text-xs font-medium uppercase">Subventions Reçues</span>
            <HandCoins className="h-4 w-4 text-secondary" />
          </div>
          <div className="mt-2 text-2xl font-bold">{fmt(totalSubRecu)}</div>
          <p className="mt-1 text-xs text-foreground-muted">sur {fmt(totalSubAccorde)} accordés</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="flex items-center justify-between text-foreground-muted">
            <span className="text-xs font-medium uppercase">Exécution Budgétaire</span>
            <FolderKanban className="h-4 w-4 text-info" />
          </div>
          <div className="mt-2 text-2xl font-bold">{tauxExecution}%</div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
            <div className="h-full bg-primary" style={{ width: `${Math.min(100, tauxExecution)}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="flex items-center justify-between text-foreground-muted">
            <span className="text-xs font-medium uppercase">Bénéficiaires & Activités</span>
            <Users className="h-4 w-4 text-success" />
          </div>
          <div className="mt-2 text-2xl font-bold">{db.beneficiaires.length}</div>
          <p className="mt-1 text-xs text-foreground-muted">{db.activites.length} activités · Dons : {fmt(totalDons)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Demandes de fonds à traiter ({demandesEnAttente.length})</h2>
            <button onClick={() => onNavigate('demandes')} className="text-xs font-medium text-primary hover:underline">
              Tout voir
            </button>
          </div>
          {demandesEnAttente.length === 0 ? (
            <p className="text-sm text-foreground-muted">Aucune demande en attente.</p>
          ) : (
            <div className="space-y-2.5">
              {demandesEnAttente.slice(0, 5).map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-background/50 p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-primary">{d.reference}</span>
                      {d.urgence !== 'normale' && (
                        <span className="inline-flex items-center gap-1 rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-medium text-secondary">
                          <AlertCircle className="h-3 w-3" /> {d.urgence}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium">{d.objet}</p>
                    <p className="text-xs text-foreground-muted">Demandeur : {d.demandeur}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold">{fmt(d.montant_demande)}</div>
                    <span className="inline-block rounded-full bg-accent-clair px-2 py-0.5 text-[11px] font-medium text-primary">
                      {d.statut.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Activités récentes (Formations, Coaching...)</h2>
            <button onClick={() => onNavigate('activites')} className="text-xs font-medium text-primary hover:underline">
              Gérer
            </button>
          </div>
          <div className="space-y-2.5">
            {db.activites.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-background/50 p-3">
                <div className="flex items-start gap-2.5">
                  <CalendarCheck className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">{a.titre}</p>
                    <p className="text-xs text-foreground-muted">
                      {a.type_activite.toUpperCase()} · {a.lieu} · {a.date_debut}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <span className="font-semibold">{a.nb_participants_reels}/{a.nb_participants_prevus} part.</span>
                  <div className="text-foreground-muted">{a.statut}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

