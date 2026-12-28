'use client'

import { useState } from 'react'
import { Plus, Trash2, AlertTriangle, ArrowDownCircle, ArrowUpCircle, Printer, Pencil, FileText } from 'lucide-react'
import type { ArticleStock, CongeRH, DAssongDatabase, PersonnelMembre, PointageRH } from '@/lib/types'
import { formatMontantEspace, formatNombreEspace } from '@/lib/format'
import { calculerBulletinPaie, REGLES_PAIE_ONG } from '@/lib/rh-sycebnl'
import type { ReferentielOngCode } from '@/lib/referentiels-ong'
import { imprimerBonLivraisonStockPDF, imprimerBulletinPaiePDF, imprimerFeuillePointagePDF, imprimerListePersonnelPDF, imprimerListeStocksPDF } from '@/lib/documents-pdf'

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
  const [rhTab, setRhTab] = useState<'equipe' | 'pointage' | 'conges' | 'paie'>('equipe')
  const [editPersId, setEditPersId] = useState<string | null>(null)

  // Personnel
  const [pNom, setPNom] = useState('')
  const [pPoste, setPPoste] = useState('')
  const [pDept, setPDept] = useState('Programmes & Terrain')
  const [pContrat, setPContrat] = useState<PersonnelMembre['type_contrat']>('CDI')
  const [pSalaire, setPSalaire] = useState('')
  const [pTel, setPTel] = useState('')

  // Pointage
  const [ptPers, setPtPers] = useState(db.personnel[0]?.id || '')
  const [ptProjet, setPtProjet] = useState(db.projets[0]?.id || '')
  const [ptHeures, setPtHeures] = useState('8')
  const [ptTache, setPtTache] = useState('')
  const [ptStatut, setPtStatut] = useState<PointageRH['statut']>('present')

  // Congés
  const [cgPers, setCgPers] = useState(db.personnel[0]?.id || '')
  const [cgType, setCgType] = useState<CongeRH['type_conge']>('annuel')
  const [cgDebut, setCgDebut] = useState('')
  const [cgFin, setCgFin] = useState('')
  const [cgJours, setCgJours] = useState('5')

  // Paie
  const [paiePays, setPaiePays] = useState<ReferentielOngCode>('OHADA')
  const [paiePeriode, setPaiePeriode] = useState(new Date().toISOString().slice(0, 7))
  const [paiePrimes, setPaiePrimes] = useState('0')

  // Stocks
  const [sCode, setSCode] = useState('')
  const [sDes, setSDes] = useState('')
  const [sCat, setSCat] = useState<ArticleStock['categorie']>('kits_beneficiaires')
  const [sUnite, setSUnite] = useState('unité')
  const [sQte, setSQte] = useState('')
  const [sSeuil, setSSeuil] = useState('5')
  const [sCout, setSCout] = useState('')
  const [sMagasin, setSMagasin] = useState('Magasin Central')

  const savePersonnel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!pNom.trim()) return
    if (editPersId) {
      onUpdate(
        {
          ...db,
          personnel: db.personnel.map((x) =>
            x.id === editPersId
              ? { ...x, nom_complet: pNom.trim(), poste: pPoste.trim(), departement: pDept, type_contrat: pContrat, salaire_brut: Number(pSalaire || 0), telephone: pTel.trim() }
              : x
          ),
        },
        'MODIFICATION',
        'personnel',
        pNom.trim()
      )
      setEditPersId(null)
    } else {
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
    }
    setPNom(''); setPPoste(''); setPSalaire(''); setPTel('')
  }

  const addPointage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ptPers || !ptTache.trim()) return
    const item: PointageRH = {
      id: `pt-${Date.now()}`,
      personnel_id: ptPers,
      projet_id: ptProjet,
      date_pointage: new Date().toISOString().slice(0, 10),
      heures_travaillees: Number(ptHeures || 8),
      tache: ptTache.trim(),
      statut: ptStatut,
    }
    onUpdate({ ...db, pointages_rh: [item, ...db.pointages_rh] }, 'POINTAGE', 'rh', item.tache)
    setPtTache('')
  }

  const addConge = (e: React.FormEvent) => {
    e.preventDefault()
    if (!cgPers || !cgDebut || !cgFin) return
    const item: CongeRH = {
      id: `cg-${Date.now()}`,
      personnel_id: cgPers,
      type_conge: cgType,
      date_debut: cgDebut,
      date_fin: cgFin,
      jours: Number(cgJours || 1),
      statut: 'approuve',
    }
    onUpdate({ ...db, conges_rh: [item, ...db.conges_rh] }, 'CONGE', 'rh', `${cgType} (${item.jours}j)`)
  }

  const genererPaieMensuelle = () => {
    const actifs = db.personnel.filter((p) => p.statut !== 'termine')
    const primes = Number(paiePrimes || 0)
    const nouveaux = actifs.map((m) => calculerBulletinPaie(m, paiePeriode, paiePays, primes))
    const regle = REGLES_PAIE_ONG[paiePays]
    const totalBrut = nouveaux.reduce((s, b) => s + b.salaire_brut + b.primes, 0)
    const totalNet = nouveaux.reduce((s, b) => s + b.net_a_payer, 0)

    const ecriturePaie = {
      id: `ec-paie-${Date.now()}`,
      exercice: db.organisation.exercice_courant,
      date_ecriture: new Date().toISOString().slice(0, 10),
      journal: 'OD' as const,
      numero_piece: `PAIE-${paiePeriode}`,
      compte_sycebnl: regle.compteSalaire,
      libelle_compte: `Rémunérations personnel (${regle.nom})`,
      libelle_ecriture: `Paie ${paiePeriode} (${actifs.length} agents) — Net ${formatMontantEspace(totalNet, regle.devise)}`,
      debit: totalBrut,
      credit: 0,
    }

    onUpdate(
      {
        ...db,
        bulletins_paie: [...nouveaux, ...db.bulletins_paie],
        ecritures_comptables: [ecriturePaie, ...db.ecritures_comptables],
      },
      'GENERATION_PAIE',
      'paie',
      `${paiePeriode} (${paiePays}) — ${actifs.length} bulletins`
    )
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
            <h1 className="text-2xl font-bold">Ressources Humaines (RH, Pointage, Congés & Paie)</h1>
            <p className="text-sm text-foreground-muted">Effectif actif : {db.personnel.filter((p) => p.statut === 'actif').length} · Masse salariale : <strong>{fmt(masseSalariale)}</strong></p>
          </div>
          <div className="inline-flex rounded-lg border border-surface-border bg-surface p-1 text-xs font-semibold">
            {[
              { id: 'equipe', label: 'Personnel' },
              { id: 'pointage', label: 'Pointage' },
              { id: 'conges', label: 'Congés' },
              { id: 'paie', label: 'Paie & Bulletins' },
            ].map((t) => (
              <button key={t.id} onClick={() => setRhTab(t.id as typeof rhTab)} className={`rounded-md px-3 py-1.5 ${rhTab === t.id ? 'bg-primary text-primary-foreground' : 'text-foreground-muted'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {rhTab === 'equipe' && (
          <>
            <div className="flex justify-end">
              <button
                onClick={() => imprimerListePersonnelPDF(db)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
              >
                <Printer className="h-4 w-4" /> Imprimer liste du personnel (PDF)
              </button>
            </div>
            <form onSubmit={savePersonnel} className="rounded-xl border border-surface-border bg-surface p-4">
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
                <input type="number" value={pSalaire} onChange={(e) => setPSalaire(e.target.value)} placeholder="Salaire brut" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
                <input value={pTel} onChange={(e) => setPTel(e.target.value)} placeholder="Téléphone" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
                <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                  <Plus className="h-4 w-4" /> {editPersId ? 'Mettre à jour' : 'Ajouter'}
                </button>
                {editPersId && (
                  <button type="button" onClick={() => { setEditPersId(null); setPNom(''); setPPoste(''); setPSalaire(''); setPTel('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                    Annuler
                  </button>
                )}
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
                    <th className="px-4 py-3 text-right">Salaire brut</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-right">Actions</th>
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
                        <div className="inline-flex items-center gap-2">
                          <button onClick={() => { setEditPersId(p.id); setPNom(p.nom_complet); setPPoste(p.poste); setPDept(p.departement); setPContrat(p.type_contrat); setPSalaire(String(p.salaire_brut)); setPTel(p.telephone) }} className="text-primary">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => onUpdate({ ...db, personnel: db.personnel.filter((x) => x.id !== p.id) }, 'SUPPRESSION', 'personnel', p.matricule)} className="text-danger">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {rhTab === 'pointage' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button onClick={() => imprimerFeuillePointagePDF(db, db.pointages_rh)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
                <Printer className="h-4 w-4" /> Imprimer Feuille de Pointage (PDF)
              </button>
            </div>
            <form onSubmit={addPointage} className="rounded-xl border border-surface-border bg-surface p-4 grid gap-3 sm:grid-cols-6">
              <select value={ptPers} onChange={(e) => setPtPers(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                {db.personnel.map((p) => <option key={p.id} value={p.id}>{p.nom_complet}</option>)}
              </select>
              <select value={ptProjet} onChange={(e) => setPtProjet(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="">Siège / Général</option>
                {db.projets.map((pr) => <option key={pr.id} value={pr.id}>{pr.code} — {pr.nom}</option>)}
              </select>
              <input value={ptTache} onChange={(e) => setPtTache(e.target.value)} placeholder="Tâche / Mission réalisée *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
              <input type="number" step="0.5" value={ptHeures} onChange={(e) => setPtHeures(e.target.value)} placeholder="Heures" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <select value={ptStatut} onChange={(e) => setPtStatut(e.target.value as PointageRH['statut'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="present">Présent</option>
                <option value="mission">Mission terrain</option>
                <option value="conge">Congé</option>
                <option value="absent">Absent</option>
              </select>
              <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground sm:col-span-2">
                <Plus className="h-4 w-4" /> Enregistrer pointage
              </button>
            </form>
            <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
                  <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Collaborateur</th><th className="px-4 py-3">Tâche</th><th className="px-4 py-3 text-right">Heures</th><th className="px-4 py-3">Statut</th></tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {db.pointages_rh.map((pt) => {
                    const m = db.personnel.find((x) => x.id === pt.personnel_id)
                    return (
                      <tr key={pt.id}>
                        <td className="px-4 py-3">{pt.date_pointage}</td>
                        <td className="px-4 py-3 font-medium">{m?.nom_complet || '—'}</td>
                        <td className="px-4 py-3">{pt.tache}</td>
                        <td className="px-4 py-3 text-right font-semibold">{pt.heures_travaillees} h</td>
                        <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs text-primary">{pt.statut}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {rhTab === 'conges' && (
          <div className="space-y-4">
            <form onSubmit={addConge} className="rounded-xl border border-surface-border bg-surface p-4 grid gap-3 sm:grid-cols-6">
              <select value={cgPers} onChange={(e) => setCgPers(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                {db.personnel.map((p) => <option key={p.id} value={p.id}>{p.nom_complet}</option>)}
              </select>
              <select value={cgType} onChange={(e) => setCgType(e.target.value as CongeRH['type_conge'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="annuel">Congé annuel</option>
                <option value="maladie">Maladie</option>
                <option value="maternite">Maternité</option>
                <option value="mission">Ordre de mission</option>
                <option value="sans_solde">Sans solde</option>
              </select>
              <input type="date" value={cgDebut} onChange={(e) => setCgDebut(e.target.value)} required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <input type="date" value={cgFin} onChange={(e) => setCgFin(e.target.value)} required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <input type="number" value={cgJours} onChange={(e) => setCgJours(e.target.value)} placeholder="Jours" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
                <Plus className="h-4 w-4" /> Enregistrer
              </button>
            </form>
            <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
                  <tr><th className="px-4 py-3">Collaborateur</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Période</th><th className="px-4 py-3 text-right">Jours</th><th className="px-4 py-3">Statut</th></tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {db.conges_rh.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-medium">{db.personnel.find((x) => x.id === c.personnel_id)?.nom_complet || '—'}</td>
                      <td className="px-4 py-3">{c.type_conge}</td>
                      <td className="px-4 py-3">{c.date_debut} → {c.date_fin}</td>
                      <td className="px-4 py-3 text-right font-semibold">{c.jours} j</td>
                      <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs text-primary">{c.statut}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {rhTab === 'paie' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-surface-border bg-surface p-4 flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs text-foreground-muted mb-1">Système social & fiscal</label>
                <select value={paiePays} onChange={(e) => setPaiePays(e.target.value as ReferentielOngCode)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                  {Object.values(REGLES_PAIE_ONG).map((r) => <option key={r.code} value={r.code}>{r.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-foreground-muted mb-1">Période</label>
                <input type="month" value={paiePeriode} onChange={(e) => setPaiePeriode(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-foreground-muted mb-1">Primes / Indemnités</label>
                <input type="number" value={paiePrimes} onChange={(e) => setPaiePrimes(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm w-32" />
              </div>
              <button onClick={genererPaieMensuelle} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                <FileText className="h-4 w-4" /> Générer Paie & Écritures
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
                  <tr><th className="px-4 py-3">Période</th><th className="px-4 py-3">Salarié</th><th className="px-4 py-3">Pays</th><th className="px-4 py-3 text-right">Brut</th><th className="px-4 py-3 text-right">Retenues</th><th className="px-4 py-3 text-right">Net à payer</th><th className="px-4 py-3 text-right">Bulletin</th></tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {db.bulletins_paie.map((b) => {
                    const m = db.personnel.find((x) => x.id === b.personnel_id)
                    const regle = REGLES_PAIE_ONG[b.referentiel]
                    return (
                      <tr key={b.id}>
                        <td className="px-4 py-3 font-mono">{b.periode}</td>
                        <td className="px-4 py-3 font-medium">{m?.nom_complet || '—'}</td>
                        <td className="px-4 py-3 text-xs">{b.referentiel}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatMontantEspace(b.salaire_brut + b.primes, regle.devise)}</td>
                        <td className="px-4 py-3 text-right text-danger tabular-nums">{formatMontantEspace(b.cotisation_salariale + b.impot_revenu, regle.devise)}</td>
                        <td className="px-4 py-3 text-right font-bold text-primary tabular-nums">{formatMontantEspace(b.net_a_payer, regle.devise)}</td>
                        <td className="px-4 py-3 text-right">
                          {m && (
                            <button onClick={() => imprimerBulletinPaiePDF(db, b, m)} className="inline-flex items-center gap-1 rounded border border-surface-border px-2.5 py-1 text-xs font-medium hover:bg-sidebar">
                              <Printer className="h-3.5 w-3.5" /> Bulletin PDF
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
        <div className="flex flex-wrap gap-2">
          <button onClick={() => imprimerListeStocksPDF(db)} className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm font-medium hover:bg-sidebar">
            <Printer className="h-4 w-4" /> Liste des stocks (PDF)
          </button>
          <button onClick={() => imprimerBonLivraisonStockPDF(db, db.stocks)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <Printer className="h-4 w-4" /> Bon de Livraison / Inventaire (PDF)
          </button>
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
