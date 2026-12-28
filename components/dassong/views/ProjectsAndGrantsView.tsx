'use client'

import { useState } from 'react'
import { Pencil, Plus, Printer, Trash2 } from 'lucide-react'
import type { DAssongDatabase, Partenaire, Programme, Projet, Subvention } from '@/lib/types'
import { formatMontantEspace } from '@/lib/format'
import { imprimerListePartenairesPDF, imprimerListeSubventionsPDF } from '@/lib/documents-pdf'

export function ProjectsAndGrantsView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'projets' | 'subventions' | 'partenaires'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  // Programmes
  const [editProgId, setEditProgId] = useState<string | null>(null)
  const [progNom, setProgNom] = useState('')
  const [progCode, setProgCode] = useState('')

  // Projets
  const [editProjId, setEditProjId] = useState<string | null>(null)
  const [projCode, setProjCode] = useState('')
  const [projNom, setProjNom] = useState('')
  const [projProg, setProjProg] = useState(db.programmes[0]?.id || '')
  const [projResp, setProjResp] = useState('')
  const [projZone, setProjZone] = useState('')
  const [projBudget, setProjBudget] = useState('')
  const [projStatut, setProjStatut] = useState<Projet['statut']>('en_cours')

  // Subventions
  const [editSubId, setEditSubId] = useState<string | null>(null)
  const [subRef, setSubRef] = useState('')
  const [subIntitule, setSubIntitule] = useState('')
  const [subBailleur, setSubBailleur] = useState(db.partenaires[0]?.id || '')
  const [subProjet, setSubProjet] = useState(db.projets[0]?.id || '')
  const [subAccorde, setSubAccorde] = useState('')
  const [subRecu, setSubRecu] = useState('')

  // Partenaires
  const [partNom, setPartNom] = useState('')
  const [partType, setPartType] = useState<Partenaire['type_partenaire']>('bailleur')
  const [partPays, setPartPays] = useState('International')
  const [partEmail, setPartEmail] = useState('')
  const [partTel, setPartTel] = useState('')

  const saveProgramme = (e: React.FormEvent) => {
    e.preventDefault()
    if (!progNom.trim()) return
    if (editProgId) {
      onUpdate(
        {
          ...db,
          programmes: db.programmes.map((pr) =>
            pr.id === editProgId ? { ...pr, code: progCode.trim() || pr.code, nom: progNom.trim() } : pr
          ),
        },
        'MODIFICATION',
        'programme',
        progNom.trim()
      )
      setEditProgId(null)
    } else {
      const item: Programme = {
        id: `prog-${Date.now()}`,
        code: progCode.trim() || `PRG-${db.programmes.length + 1}`,
        nom: progNom.trim(),
        objectif_global: '',
        date_debut: new Date().toISOString().slice(0, 10),
        date_fin: '',
        statut: 'en_cours',
      }
      onUpdate({ ...db, programmes: [item, ...db.programmes] }, 'CREATION', 'programme', item.nom)
    }
    setProgNom(''); setProgCode('')
  }

  const saveProjet = (e: React.FormEvent) => {
    e.preventDefault()
    if (!projNom.trim()) return
    if (editProjId) {
      onUpdate(
        {
          ...db,
          projets: db.projets.map((p) =>
            p.id === editProjId
              ? {
                  ...p,
                  programme_id: projProg,
                  code: projCode.trim() || p.code,
                  nom: projNom.trim(),
                  responsable: projResp.trim() || 'À désigner',
                  zone_intervention: projZone.trim() || 'National',
                  budget_total: Number(projBudget || 0),
                  statut: projStatut,
                }
              : p
          ),
        },
        'MODIFICATION',
        'projet',
        projNom.trim()
      )
      setEditProjId(null)
    } else {
      const item: Projet = {
        id: `proj-${Date.now()}`,
        programme_id: projProg,
        code: projCode.trim() || `PRJ-${db.projets.length + 1}`,
        nom: projNom.trim(),
        responsable: projResp.trim() || 'À désigner',
        zone_intervention: projZone.trim() || 'National',
        date_debut: new Date().toISOString().slice(0, 10),
        date_fin: '',
        budget_total: Number(projBudget || 0),
        statut: projStatut,
      }
      onUpdate({ ...db, projets: [item, ...db.projets] }, 'CREATION', 'projet', item.nom)
    }
    setProjCode(''); setProjNom(''); setProjResp(''); setProjZone(''); setProjBudget('')
  }

  const saveSubvention = (e: React.FormEvent) => {
    e.preventDefault()
    if (!subIntitule.trim()) return
    if (editSubId) {
      onUpdate(
        {
          ...db,
          subventions: db.subventions.map((s) =>
            s.id === editSubId
              ? {
                  ...s,
                  bailleur_id: subBailleur,
                  projet_id: subProjet,
                  reference_convention: subRef.trim() || s.reference_convention,
                  intitule: subIntitule.trim(),
                  montant_accorde: Number(subAccorde || 0),
                  montant_recu: Number(subRecu || 0),
                }
              : s
          ),
        },
        'MODIFICATION',
        'subvention',
        subIntitule.trim()
      )
      setEditSubId(null)
    } else {
      const item: Subvention = {
        id: `sub-${Date.now()}`,
        bailleur_id: subBailleur,
        projet_id: subProjet,
        reference_convention: subRef.trim() || `CONV-${Date.now().toString().slice(-4)}`,
        intitule: subIntitule.trim(),
        montant_accorde: Number(subAccorde || 0),
        montant_recu: Number(subRecu || 0),
        date_signature: new Date().toISOString().slice(0, 10),
        date_echeance: '',
        conditions: '',
        statut: 'active',
      }
      onUpdate({ ...db, subventions: [item, ...db.subventions] }, 'CREATION', 'subvention', `${item.reference_convention} — ${item.intitule}`)
    }
    setSubRef(''); setSubIntitule(''); setSubAccorde(''); setSubRecu('')
  }

  const addPartenaire = (e: React.FormEvent) => {
    e.preventDefault()
    if (!partNom.trim()) return
    const item: Partenaire = {
      id: `part-${Date.now()}`,
      nom: partNom.trim(),
      type_partenaire: partType,
      pays: partPays.trim(),
      email: partEmail.trim(),
      telephone: partTel.trim(),
      referent: '',
      notes: '',
    }
    onUpdate({ ...db, partenaires: [item, ...db.partenaires] }, 'CREATION', 'partenaire', item.nom)
    setPartNom(''); setPartEmail(''); setPartTel('')
  }

  if (mode === 'projets') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Programmes & Projets</h1>

        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={saveProgramme} className="rounded-xl border border-surface-border bg-surface p-4 space-y-3">
            <h2 className="font-semibold">{editProgId ? 'Modifier le Programme' : 'Nouveau Programme'}</h2>
            <input value={progCode} onChange={(e) => setProgCode(e.target.value)} placeholder="Code (ex: PRG-02)" className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={progNom} onChange={(e) => setProgNom(e.target.value)} placeholder="Intitulé du programme *" required className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                <Plus className="h-4 w-4" /> {editProgId ? 'Mettre à jour' : 'Ajouter'}
              </button>
              {editProgId && (
                <button type="button" onClick={() => { setEditProgId(null); setProgCode(''); setProgNom('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                  Annuler
                </button>
              )}
            </div>
            <div className="divide-y divide-surface-border text-xs pt-2">
              {db.programmes.map((pr) => (
                <div key={pr.id} className="flex items-center justify-between py-1.5">
                  <span className="truncate pr-2"><strong className="font-mono text-primary">{pr.code}</strong> {pr.nom}</span>
                  <div className="inline-flex gap-1.5 shrink-0">
                    <button type="button" onClick={() => { setEditProgId(pr.id); setProgCode(pr.code); setProgNom(pr.nom) }} className="text-primary"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => onUpdate({ ...db, programmes: db.programmes.filter((x) => x.id !== pr.id) }, 'SUPPRESSION', 'programme', pr.code)} className="text-danger"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </form>

          <form onSubmit={saveProjet} className="rounded-xl border border-surface-border bg-surface p-4 space-y-3 lg:col-span-2">
            <h2 className="font-semibold">{editProjId ? 'Modifier le Projet' : 'Nouveau Projet'}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={projCode} onChange={(e) => setProjCode(e.target.value)} placeholder="Code projet (ex: P-SANTE-26)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <select value={projProg} onChange={(e) => setProjProg(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="">-- Sans programme --</option>
                {db.programmes.map((pr) => (
                  <option key={pr.id} value={pr.id}>{pr.code} — {pr.nom}</option>
                ))}
              </select>
              <input value={projNom} onChange={(e) => setProjNom(e.target.value)} placeholder="Nom du projet *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
              <input value={projResp} onChange={(e) => setProjResp(e.target.value)} placeholder="Chef de projet" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <input value={projZone} onChange={(e) => setProjZone(e.target.value)} placeholder="Zone d’intervention" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <input type="number" value={projBudget} onChange={(e) => setProjBudget(e.target.value)} placeholder="Budget total" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <select value={projStatut} onChange={(e) => setProjStatut(e.target.value as Projet['statut'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="planifie">Planifié</option>
                <option value="en_cours">En cours</option>
                <option value="suspendu">Suspendu</option>
                <option value="cloture">Clôturé</option>
              </select>
              <div className="flex gap-2 sm:col-span-2">
                <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                  <Plus className="h-4 w-4" /> {editProjId ? 'Enregistrer les modifications' : 'Créer le projet'}
                </button>
                {editProjId && (
                  <button type="button" onClick={() => { setEditProjId(null); setProjCode(''); setProjNom(''); setProjResp(''); setProjZone(''); setProjBudget('') }} className="rounded-lg border border-surface-border px-4 py-2 text-sm">
                    Annuler
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Projet</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3">Zone</th>
                <th className="px-4 py-3 text-right">Budget</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.projets.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-primary">{p.code}</td>
                  <td className="px-4 py-3 font-medium">{p.nom}</td>
                  <td className="px-4 py-3">{p.responsable}</td>
                  <td className="px-4 py-3">{p.zone_intervention}</td>
                  <td className="px-4 py-3 text-right font-semibold">{fmt(p.budget_total)}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{p.statut}</span></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditProjId(p.id); setProjCode(p.code); setProjNom(p.nom); setProjProg(p.programme_id);
                          setProjResp(p.responsable); setProjZone(p.zone_intervention); setProjBudget(String(p.budget_total)); setProjStatut(p.statut)
                        }}
                        className="text-primary"
                        title="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onUpdate({ ...db, projets: db.projets.filter((x) => x.id !== p.id) }, 'SUPPRESSION', 'projet', p.nom)}
                        className="text-danger"
                        title="Supprimer"
                      >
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

  if (mode === 'subventions') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Subventions & Conventions Bailleurs</h1>
          <button
            onClick={() => imprimerListeSubventionsPDF(db)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Printer className="h-4 w-4" /> Imprimer liste (PDF)
          </button>
        </div>
        <form onSubmit={saveSubvention} className="rounded-xl border border-surface-border bg-surface p-4">
          <h2 className="mb-3 font-semibold">{editSubId ? 'Modifier la Subvention' : 'Enregistrer une Subvention'}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input value={subRef} onChange={(e) => setSubRef(e.target.value)} placeholder="Réf. convention (ex: CONV-2026-01)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={subIntitule} onChange={(e) => setSubIntitule(e.target.value)} placeholder="Intitulé de la subvention *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={subBailleur} onChange={(e) => setSubBailleur(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="">-- Bailleur --</option>
              {db.partenaires.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
            </select>
            <select value={subProjet} onChange={(e) => setSubProjet(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="">-- Projet affecté --</option>
              {db.projets.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
            </select>
            <input type="number" value={subAccorde} onChange={(e) => setSubAccorde(e.target.value)} placeholder="Montant accordé" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={subRecu} onChange={(e) => setSubRecu(e.target.value)} placeholder="Montant déjà reçu" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                <Plus className="h-4 w-4" /> {editSubId ? 'Mettre à jour' : 'Enregistrer'}
              </button>
              {editSubId && (
                <button type="button" onClick={() => { setEditSubId(null); setSubRef(''); setSubIntitule(''); setSubAccorde(''); setSubRecu('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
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
                <th className="px-4 py-3">Convention</th>
                <th className="px-4 py-3">Intitulé</th>
                <th className="px-4 py-3">Bailleur</th>
                <th className="px-4 py-3 text-right">Accordé</th>
                <th className="px-4 py-3 text-right">Reçu</th>
                <th className="px-4 py-3 text-right">Reste à recevoir</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.subventions.map((s) => {
                const bailleur = db.partenaires.find((p) => p.id === s.bailleur_id)?.nom || '—'
                return (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-primary">{s.reference_convention}</td>
                    <td className="px-4 py-3 font-medium">{s.intitule}</td>
                    <td className="px-4 py-3">{bailleur}</td>
                    <td className="px-4 py-3 text-right">{fmt(s.montant_accorde)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-success">{fmt(s.montant_recu)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-secondary">{fmt(Math.max(0, s.montant_accorde - s.montant_recu))}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditSubId(s.id); setSubRef(s.reference_convention); setSubIntitule(s.intitule);
                            setSubBailleur(s.bailleur_id); setSubProjet(s.projet_id); setSubAccorde(String(s.montant_accorde)); setSubRecu(String(s.montant_recu))
                          }}
                          className="text-primary"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onUpdate({ ...db, subventions: db.subventions.filter((x) => x.id !== s.id) }, 'SUPPRESSION', 'subvention', s.reference_convention)}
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Partenaires & Bailleurs de Fonds</h1>
        <button
          onClick={() => imprimerListePartenairesPDF(db)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Printer className="h-4 w-4" /> Imprimer liste (PDF)
        </button>
      </div>
      <form onSubmit={addPartenaire} className="rounded-xl border border-surface-border bg-surface p-4">
        <div className="grid gap-3 sm:grid-cols-5">
          <input value={partNom} onChange={(e) => setPartNom(e.target.value)} placeholder="Nom du partenaire / bailleur *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          <select value={partType} onChange={(e) => setPartType(e.target.value as Partenaire['type_partenaire'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            <option value="bailleur">Bailleur de fonds</option>
            <option value="technique">Partenaire technique</option>
            <option value="ong_partenaire">ONG Partenaire</option>
            <option value="mecene">Mécène / Entreprise</option>
            <option value="etat">État / Collectivité</option>
          </select>
          <input value={partPays} onChange={(e) => setPartPays(e.target.value)} placeholder="Pays" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            <Plus className="h-4 w-4" /> Ajouter
          </button>
          <input value={partEmail} onChange={(e) => setPartEmail(e.target.value)} placeholder="Email" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          <input value={partTel} onChange={(e) => setPartTel(e.target.value)} placeholder="Téléphone" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
            <tr>
              <th className="px-4 py-3">Partenaire</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Pays</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {db.partenaires.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium">{p.nom}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{p.type_partenaire}</span></td>
                <td className="px-4 py-3">{p.pays}</td>
                <td className="px-4 py-3 text-xs text-foreground-muted">{p.email} {p.telephone}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onUpdate({ ...db, partenaires: db.partenaires.filter((x) => x.id !== p.id) }, 'SUPPRESSION', 'partenaire', p.nom)}
                    className="text-danger"
                  >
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
