'use client'

import { useState } from 'react'
import { Plus, CheckCircle2, XCircle, Banknote, Trash2, Printer, Pencil } from 'lucide-react'
import type { DAssongDatabase, DemandeFonds, LigneBudgetaire } from '@/lib/types'
import { formatMontantEspace } from '@/lib/format'
import { imprimerBudgetProjetPDF } from '@/lib/documents-pdf'

export function BudgetsAndRequestsView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'budgets' | 'demandes'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  const [editLigneId, setEditLigneId] = useState<string | null>(null)
  const [projetId, setProjetId] = useState(db.projets[0]?.id || '')
  const [codeLigne, setCodeLigne] = useState('')
  const [rubrique, setRubrique] = useState('')
  const [categorie, setCategorie] = useState<LigneBudgetaire['categorie']>('activites')
  const [montantPrevu, setMontantPrevu] = useState('')

  const [editDfId, setEditDfId] = useState<string | null>(null)
  const [dfProjet, setDfProjet] = useState(db.projets[0]?.id || '')
  const [dfLigne, setDfLigne] = useState(db.lignes_budgetaires[0]?.id || '')
  const [dfObjet, setDfObjet] = useState('')
  const [dfMontant, setDfMontant] = useState('')
  const [dfDemandeur, setDfDemandeur] = useState('')
  const [dfBenef, setDfBenef] = useState('')
  const [dfBenefId, setDfBenefId] = useState('')
  const [dfUrgence, setDfUrgence] = useState<DemandeFonds['urgence']>('normale')

  const saveLigne = (e: React.FormEvent) => {
    e.preventDefault()
    if (!rubrique.trim()) return
    if (editLigneId) {
      onUpdate(
        {
          ...db,
          lignes_budgetaires: db.lignes_budgetaires.map((l) =>
            l.id === editLigneId
              ? {
                ...l,
                projet_id: projetId,
                code_ligne: codeLigne.trim() || l.code_ligne,
                rubrique: rubrique.trim(),
                categorie,
                montant_prevu: Number(montantPrevu || 0),
              }
              : l
          ),
        },
        'MODIFICATION',
        'ligne_budgetaire',
        rubrique.trim()
      )
      setEditLigneId(null)
    } else {
      const item: LigneBudgetaire = {
        id: `lb-${Date.now()}`,
        projet_id: projetId,
        exercice: db.organisation.exercice_courant,
        code_ligne: codeLigne.trim() || `L-${db.lignes_budgetaires.length + 1}`,
        rubrique: rubrique.trim(),
        categorie,
        montant_prevu: Number(montantPrevu || 0),
        montant_engage: 0,
        montant_decaisse: 0,
      }
      onUpdate({ ...db, lignes_budgetaires: [item, ...db.lignes_budgetaires] }, 'CREATION', 'ligne_budgetaire', item.rubrique)
    }
    setCodeLigne(''); setRubrique(''); setMontantPrevu('')
  }

  const saveDemande = (e: React.FormEvent) => {
    e.preventDefault()
    if (!dfObjet.trim()) return
    if (editDfId) {
      onUpdate(
        {
          ...db,
          demandes_fonds: db.demandes_fonds.map((d) =>
            d.id === editDfId
              ? {
                ...d,
                projet_id: dfProjet,
                ligne_budgetaire_id: dfLigne,
                objet: dfObjet.trim(),
                montant_demande: Number(dfMontant || 0),
                demandeur: dfDemandeur.trim() || d.demandeur,
                beneficiaire_paiement: dfBenef.trim() || d.beneficiaire_paiement,
                beneficiaire_id: dfBenefId || undefined,
                urgence: dfUrgence,
              }
              : d
          ),
        },
        'MODIFICATION',
        'demande_fonds',
        dfObjet.trim()
      )
      setEditDfId(null)
    } else {
      const item: DemandeFonds = {
        id: `df-${Date.now()}`,
        projet_id: dfProjet,
        ligne_budgetaire_id: dfLigne,
        reference: `DF-${db.organisation.exercice_courant}-${String(db.demandes_fonds.length + 1).padStart(3, '0')}`,
        objet: dfObjet.trim(),
        montant_demande: Number(dfMontant || 0),
        demandeur: dfDemandeur.trim() || 'Chef de projet',
        beneficiaire_paiement: dfBenef.trim() || 'Prestataire',
        beneficiaire_id: dfBenefId || undefined,
        date_demande: new Date().toISOString().slice(0, 10),
        urgence: dfUrgence,
        statut: 'soumise',
      }
      onUpdate({ ...db, demandes_fonds: [item, ...db.demandes_fonds] }, 'SOUMISSION', 'demande_fonds', `${item.reference} (${fmt(item.montant_demande)})`)
    }
    setDfObjet(''); setDfMontant(''); setDfBenef(''); setDfBenefId(''); setDfDemandeur('')
  }

  const advanceDemande = (df: DemandeFonds, nextStatut: DemandeFonds['statut']) => {
    const updatedDemandes = db.demandes_fonds.map((d) =>
      d.id === df.id ? { ...d, statut: nextStatut, valide_par: 'Direction / RAF' } : d
    )
    let nextDb: DAssongDatabase = { ...db, demandes_fonds: updatedDemandes }

    if (nextStatut === 'decaissee') {
      nextDb.lignes_budgetaires = nextDb.lignes_budgetaires.map((l) =>
        l.id === df.ligne_budgetaire_id
          ? { ...l, montant_decaisse: l.montant_decaisse + df.montant_demande }
          : l
      )
      const compte = nextDb.comptes_tresorerie[0]
      if (compte) {
        nextDb.comptes_tresorerie = nextDb.comptes_tresorerie.map((c, idx) =>
          idx === 0 ? { ...c, solde_actuel: c.solde_actuel - df.montant_demande } : c
        )
        nextDb.mouvements_tresorerie = [
          {
            id: `mv-${Date.now()}`,
            compte_id: compte.id,
            projet_id: df.projet_id,
            demande_fonds_id: df.id,
            date_operation: new Date().toISOString().slice(0, 10),
            type_mouvement: 'decaissement',
            categorie: 'Décaissement demande de fonds',
            libelle: `${df.reference} — ${df.objet}`,
            reference_piece: df.reference,
            mode_paiement: 'virement',
            montant: df.montant_demande,
          },
          ...nextDb.mouvements_tresorerie,
        ]
        nextDb.ecritures_comptables = [
          {
            id: `ec-${Date.now()}`,
            exercice: db.organisation.exercice_courant,
            date_ecriture: new Date().toISOString().slice(0, 10),
            journal: 'BQ',
            numero_piece: df.reference,
            compte_sycebnl: '628',
            libelle_compte: 'Charges d’activités et prestations projets',
            libelle_ecriture: df.objet,
            debit: df.montant_demande,
            credit: 0,
            projet_id: df.projet_id,
          },
          ...nextDb.ecritures_comptables,
        ]
      }
    }

    onUpdate(nextDb, `STATUT_${nextStatut.toUpperCase()}`, 'demande_fonds', `${df.reference} -> ${nextStatut}`)
  }

  if (mode === 'budgets') {
    const totalPrevu = db.lignes_budgetaires.reduce((s, l) => s + l.montant_prevu, 0)
    const totalDecaisse = db.lignes_budgetaires.reduce((s, l) => s + l.montant_decaisse, 0)

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Budgets & Suivi d’Exécution</h1>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm">
              Prévu : <span className="font-bold">{fmt(totalPrevu)}</span> · Décaissé : <span className="font-bold text-primary">{fmt(totalDecaisse)}</span>
            </div>
            <button onClick={() => imprimerBudgetProjetPDF(db)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              <Printer className="h-4 w-4" /> Imprimer Budget (PDF)
            </button>
          </div>
        </div>

        <form onSubmit={saveLigne} className="rounded-xl border border-surface-border bg-surface p-4">
          <h2 className="mb-3 font-semibold">{editLigneId ? 'Modifier la ligne budgétaire' : 'Ajouter une ligne budgétaire'}</h2>
          <div className="grid gap-3 sm:grid-cols-5">
            <select value={projetId} onChange={(e) => setProjetId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {db.projets.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
            </select>
            <input value={codeLigne} onChange={(e) => setCodeLigne(e.target.value)} placeholder="Code (ex: 621-FORM)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={rubrique} onChange={(e) => setRubrique(e.target.value)} placeholder="Rubrique budgétaire *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={categorie} onChange={(e) => setCategorie(e.target.value as LigneBudgetaire['categorie'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="activites">Activités terrain</option>
              <option value="personnel">Personnel & Honoraires</option>
              <option value="equipement">Équipements</option>
              <option value="fonctionnement">Fonctionnement</option>
              <option value="suivi_evaluation">Suivi & Évaluation</option>
            </select>
            <input type="number" value={montantPrevu} onChange={(e) => setMontantPrevu(e.target.value)} placeholder="Montant prévu" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                <Plus className="h-4 w-4" /> {editLigneId ? 'Mettre à jour' : 'Ajouter'}
              </button>
              {editLigneId && (
                <button type="button" onClick={() => { setEditLigneId(null); setCodeLigne(''); setRubrique(''); setMontantPrevu('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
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
                <th className="px-4 py-3">Rubrique</th>
                <th className="px-4 py-3">Projet</th>
                <th className="px-4 py-3 text-right">Prévu</th>
                <th className="px-4 py-3 text-right">Décaissé</th>
                <th className="px-4 py-3 text-right">Disponible</th>
                <th className="px-4 py-3 text-right">Taux</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.lignes_budgetaires.map((l) => {
                const proj = db.projets.find((p) => p.id === l.projet_id)?.code || '—'
                const dispo = l.montant_prevu - l.montant_decaisse
                const taux = l.montant_prevu > 0 ? Math.round((l.montant_decaisse / l.montant_prevu) * 100) : 0
                return (
                  <tr key={l.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-primary">{l.code_ligne}</td>
                    <td className="px-4 py-3 font-medium">{l.rubrique}</td>
                    <td className="px-4 py-3">{proj}</td>
                    <td className="px-4 py-3 text-right">{fmt(l.montant_prevu)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{fmt(l.montant_decaisse)}</td>
                    <td className={`px-4 py-3 text-right font-semibold ${dispo < 0 ? 'text-danger' : 'text-success'}`}>{fmt(dispo)}</td>
                    <td className="px-4 py-3 text-right">{taux}%</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditLigneId(l.id); setProjetId(l.projet_id); setCodeLigne(l.code_ligne);
                            setRubrique(l.rubrique); setCategorie(l.categorie); setMontantPrevu(String(l.montant_prevu))
                          }}
                          className="text-primary"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onUpdate({ ...db, lignes_budgetaires: db.lignes_budgetaires.filter((x) => x.id !== l.id) }, 'SUPPRESSION', 'ligne_budgetaire', l.code_ligne)}
                          className="text-danger"
                        >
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
      <h1 className="text-2xl font-bold">Demandes de Fonds & Circuit de Validation</h1>
      <form onSubmit={saveDemande} className="rounded-xl border border-surface-border bg-surface p-4">
        <h2 className="mb-3 font-semibold">{editDfId ? 'Modifier la Demande de Fonds' : 'Nouvelle Demande de Fonds'}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <select value={dfProjet} onChange={(e) => setDfProjet(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            {db.projets.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
          </select>
          <select value={dfLigne} onChange={(e) => setDfLigne(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            {db.lignes_budgetaires.map((l) => <option key={l.id} value={l.id}>{l.code_ligne} — {l.rubrique}</option>)}
          </select>
          <select value={dfUrgence} onChange={(e) => setDfUrgence(e.target.value as DemandeFonds['urgence'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            <option value="normale">Urgence : Normale</option>
            <option value="urgente">Urgence : Urgente</option>
            <option value="critique">Urgence : Critique</option>
          </select>
          <input value={dfObjet} onChange={(e) => setDfObjet(e.target.value)} placeholder="Objet de la demande *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          <input type="number" value={dfMontant} onChange={(e) => setDfMontant(e.target.value)} placeholder="Montant demandé *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input value={dfDemandeur} onChange={(e) => setDfDemandeur(e.target.value)} placeholder="Demandeur" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <select
            value={dfBenefId}
            onChange={(e) => {
              setDfBenefId(e.target.value)
              const b = db.beneficiaires.find((x) => x.id === e.target.value)
              if (b) setDfBenef(`${b.code} — ${b.nom_complet}`)
            }}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          >
            <option value="">Destinataire libre / Prestataire</option>
            {db.beneficiaires.map((b) => <option key={b.id} value={b.id}>Bénéficiaire : {b.code} — {b.nom_complet}</option>)}
          </select>
          <input value={dfBenef} onChange={(e) => setDfBenef(e.target.value)} placeholder="Bénéficiaire du paiement" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <div className="flex gap-2">
            <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> {editDfId ? 'Mettre à jour' : 'Soumettre'}
            </button>
            {editDfId && (
              <button type="button" onClick={() => { setEditDfId(null); setDfObjet(''); setDfMontant(''); setDfBenef(''); setDfDemandeur('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                Annuler
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="space-y-3">
        {db.demandes_fonds.map((df) => (
          <div key={df.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-surface-border bg-surface p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary">{df.reference}</span>
                <span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{df.statut.replace('_', ' ')}</span>
                <span className="text-xs text-foreground-muted">{df.date_demande}</span>
              </div>
              <p className="mt-1 font-semibold">{df.objet}</p>
              <p className="text-xs text-foreground-muted">Demandeur : {df.demandeur} · Bénéficiaire : {df.beneficiaire_paiement}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold">{fmt(df.montant_demande)}</span>
              {df.statut !== 'decaissee' && (
                <button
                  onClick={() => {
                    setEditDfId(df.id); setDfProjet(df.projet_id); setDfLigne(df.ligne_budgetaire_id);
                    setDfObjet(df.objet); setDfMontant(String(df.montant_demande)); setDfDemandeur(df.demandeur);
                    setDfBenef(df.beneficiaire_paiement); setDfBenefId(df.beneficiaire_id || ''); setDfUrgence(df.urgence)
                  }}
                  title="Modifier"
                  className="text-primary"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {df.statut === 'soumise' && (
                <button onClick={() => advanceDemande(df, 'approuvee_finance')} className="inline-flex items-center gap-1 rounded-lg bg-info px-3 py-1.5 text-xs font-medium text-white hover:opacity-90">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approuver
                </button>
              )}
              {(df.statut === 'validee_technique' || df.statut === 'approuvee_finance') && (
                <button onClick={() => advanceDemande(df, 'decaissee')} className="inline-flex items-center gap-1 rounded-lg bg-success px-3 py-1.5 text-xs font-medium text-white hover:opacity-90">
                  <Banknote className="h-3.5 w-3.5" /> Décaisser
                </button>
              )}
              {df.statut !== 'decaissee' && df.statut !== 'rejetee' && (
                <button onClick={() => advanceDemande(df, 'rejetee')} className="inline-flex items-center gap-1 rounded-lg border border-danger/30 px-2.5 py-1.5 text-xs font-medium text-danger hover:bg-danger/10">
                  <XCircle className="h-3.5 w-3.5" /> Rejeter
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
