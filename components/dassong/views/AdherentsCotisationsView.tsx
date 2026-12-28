'use client'

import { useState } from 'react'
import { Plus, Printer, Pencil, Trash2 } from 'lucide-react'
import type { Adherent, Cotisation, DAssongDatabase } from '@/lib/types'
import { formatMontantEspace } from '@/lib/format'
import { imprimerListeAdherentsPDF, imprimerRecuCotisationPDF } from '@/lib/documents-pdf'

export function AdherentsCotisationsView({
  db,
  onUpdate,
}: {
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)
  const [tab, setTab] = useState<'adherents' | 'cotisations'>('adherents')
  const [editId, setEditId] = useState<string | null>(null)

  const [nom, setNom] = useState('')
  const [genre, setGenre] = useState<'F' | 'M'>('F')
  const [age, setAge] = useState('')
  const [tel, setTel] = useState('')
  const [email, setEmail] = useState('')
  const [qualite, setQualite] = useState<Adherent['qualite']>('actif')

  const [cotAdhId, setCotAdhId] = useState(db.adherents[0]?.id || '')
  const [cotAnnee, setCotAnnee] = useState(String(db.organisation.exercice_courant))
  const [cotDu, setCotDu] = useState('15000')
  const [cotPaye, setCotPaye] = useState('15000')
  const [cotMode, setCotMode] = useState<Cotisation['mode_paiement']>('wave')

  const saveAdherent = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nom.trim()) return
    if (editId) {
      const next = db.adherents.map((a) =>
        a.id === editId
          ? { ...a, nom_complet: nom.trim(), genre, age: age ? Number(age) : undefined, telephone: tel.trim(), email: email.trim(), qualite }
          : a
      )
      onUpdate({ ...db, adherents: next }, 'MODIFICATION', 'adherent', nom.trim())
      setEditId(null)
    } else {
      const item: Adherent = {
        id: `adh-${Date.now()}`,
        numero_membre: `ADH-${String(db.adherents.length + 1).padStart(3, '0')}`,
        nom_complet: nom.trim(),
        genre,
        age: age ? Number(age) : undefined,
        telephone: tel.trim(),
        email: email.trim(),
        qualite,
        date_adhesion: new Date().toISOString().slice(0, 10),
        statut: 'actif',
      }
      onUpdate({ ...db, adherents: [item, ...db.adherents] }, 'CREATION', 'adherent', `${item.numero_membre} — ${item.nom_complet}`)
    }
    setNom(''); setAge(''); setTel(''); setEmail('')
  }

  const startEdit = (a: Adherent) => {
    setEditId(a.id)
    setNom(a.nom_complet)
    setGenre(a.genre)
    setAge(a.age != null ? String(a.age) : '')
    setTel(a.telephone)
    setEmail(a.email)
    setQualite(a.qualite)
  }

  const addCotisation = (e: React.FormEvent) => {
    e.preventDefault()
    if (!cotAdhId) return
    const du = Number(cotDu || 0)
    const paye = Number(cotPaye || 0)
    const item: Cotisation = {
      id: `cot-${Date.now()}`,
      adherent_id: cotAdhId,
      annee: Number(cotAnnee || db.organisation.exercice_courant),
      periode: `Année ${cotAnnee}`,
      montant_du: du,
      montant_paye: paye,
      date_paiement: new Date().toISOString().slice(0, 10),
      mode_paiement: cotMode,
      recu_numero: `COT-${cotAnnee}-${String(db.cotisations.length + 1).padStart(3, '0')}`,
      statut: paye >= du ? 'a_jour' : paye > 0 ? 'partiel' : 'en_retard',
    }
    let nextDb: DAssongDatabase = { ...db, cotisations: [item, ...db.cotisations] }
    if (paye > 0) {
      nextDb.ecritures_comptables = [
        {
          id: `ec-${Date.now()}`,
          exercice: item.annee,
          date_ecriture: item.date_paiement,
          journal: 'CA',
          numero_piece: item.recu_numero,
          compte_sycebnl: '756',
          libelle_compte: 'Cotisations des membres et adhérents',
          libelle_ecriture: `Cotisation ${item.recu_numero}`,
          debit: 0,
          credit: paye,
        },
        ...nextDb.ecritures_comptables,
      ]
    }
    onUpdate(nextDb, 'COTISATION', 'cotisation', `${item.recu_numero} (${fmt(paye)})`)
  }

  const totalDu = db.cotisations.reduce((s, c) => s + c.montant_du, 0)
  const totalPaye = db.cotisations.reduce((s, c) => s + c.montant_paye, 0)
  const tauxRecouvrement = totalDu > 0 ? Math.round((totalPaye / totalDu) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Gestion des Adhérents & Cotisations</h1>
          <p className="text-sm text-foreground-muted">
            {db.adherents.length} adhérents · Recouvrement cotisations : <strong>{tauxRecouvrement}%</strong> ({fmt(totalPaye)} / {fmt(totalDu)})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => imprimerListeAdherentsPDF(db)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface px-3 py-1.5 text-xs font-semibold hover:bg-sidebar"
          >
            <Printer className="h-4 w-4" /> Imprimer liste adhérents (PDF)
          </button>
          <div className="inline-flex rounded-lg border border-surface-border bg-surface p-1">
            <button onClick={() => setTab('adherents')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${tab === 'adherents' ? 'bg-primary text-primary-foreground' : 'text-foreground-muted'}`}>
              Adhérents ({db.adherents.length})
            </button>
            <button onClick={() => setTab('cotisations')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${tab === 'cotisations' ? 'bg-primary text-primary-foreground' : 'text-foreground-muted'}`}>
              Cotisations ({db.cotisations.length})
            </button>
          </div>
        </div>
      </div>

      {tab === 'adherents' ? (
        <>
          <form onSubmit={saveAdherent} className="rounded-xl border border-surface-border bg-surface p-4">
            <h2 className="mb-3 font-semibold">{editId ? 'Modifier l’adhérent' : 'Nouvel Adhérent'}</h2>
            <div className="grid gap-3 sm:grid-cols-6">
              <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom complet *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
              <select value={genre} onChange={(e) => setGenre(e.target.value as 'F' | 'M')} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="F">Femme (F)</option>
                <option value="M">Homme (M)</option>
              </select>
              <input type="number" min={0} max={120} value={age} onChange={(e) => setAge(e.target.value)} placeholder="Âge" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <select value={qualite} onChange={(e) => setQualite(e.target.value as Adherent['qualite'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="actif">Membre actif</option>
                <option value="fondateur">Membre fondateur</option>
                <option value="bienfaiteur">Membre bienfaiteur</option>
                <option value="honoraire">Membre d’honneur</option>
              </select>
              <input value={tel} onChange={(e) => setTel(e.target.value)} placeholder="Téléphone" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
              <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
                <Plus className="h-4 w-4" /> {editId ? 'Enregistrer modification' : 'Inscrire'}
              </button>
              {editId && (
                <button type="button" onClick={() => { setEditId(null); setNom(''); setAge(''); setTel(''); setEmail('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                  Annuler
                </button>
              )}
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
                <tr>
                  <th className="px-4 py-3">N° Membre</th>
                  <th className="px-4 py-3">Nom complet</th>
                  <th className="px-4 py-3">Genre / Âge</th>
                  <th className="px-4 py-3">Qualité</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {db.adherents.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-primary">{a.numero_membre}</td>
                    <td className="px-4 py-3 font-medium">{a.nom_complet}</td>
                    <td className="px-4 py-3">{a.genre} {a.age != null ? `· ${a.age} ans` : ''}</td>
                    <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{a.qualite}</span></td>
                    <td className="px-4 py-3 text-xs text-foreground-muted">{a.telephone} {a.email}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button onClick={() => startEdit(a)} title="Modifier" className="text-primary hover:opacity-75"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => onUpdate({ ...db, adherents: db.adherents.filter((x) => x.id !== a.id) }, 'SUPPRESSION', 'adherent', a.numero_membre)} className="text-danger"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <form onSubmit={addCotisation} className="rounded-xl border border-surface-border bg-surface p-4">
            <h2 className="mb-3 font-semibold">Enregistrer une Cotisation (imputation compte 756)</h2>
            <div className="grid gap-3 sm:grid-cols-6">
              <select value={cotAdhId} onChange={(e) => setCotAdhId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2">
                {db.adherents.map((a) => <option key={a.id} value={a.id}>{a.numero_membre} — {a.nom_complet}</option>)}
              </select>
              <input type="number" value={cotAnnee} onChange={(e) => setCotAnnee(e.target.value)} placeholder="Année" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <input type="number" value={cotDu} onChange={(e) => setCotDu(e.target.value)} placeholder="Montant dû" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <input type="number" value={cotPaye} onChange={(e) => setCotPaye(e.target.value)} placeholder="Montant payé" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
              <select value={cotMode} onChange={(e) => setCotMode(e.target.value as Cotisation['mode_paiement'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="wave">Wave</option>
                <option value="orange_money">Orange Money</option>
                <option value="especes">Espèces</option>
                <option value="virement">Virement</option>
              </select>
              <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover sm:col-span-2">
                <Plus className="h-4 w-4" /> Encaisser cotisation
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
                <tr>
                  <th className="px-4 py-3">Reçu</th>
                  <th className="px-4 py-3">Adhérent</th>
                  <th className="px-4 py-3">Période</th>
                  <th className="px-4 py-3 text-right">Dû</th>
                  <th className="px-4 py-3 text-right">Payé</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Reçu PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {db.cotisations.map((c) => {
                  const adh = db.adherents.find((a) => a.id === c.adherent_id)
                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-mono font-semibold text-primary">{c.recu_numero}</td>
                      <td className="px-4 py-3 font-medium">{adh?.nom_complet || '—'}</td>
                      <td className="px-4 py-3">{c.periode}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmt(c.montant_du)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-success tabular-nums">{fmt(c.montant_paye)}</td>
                      <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{c.statut.replace('_', ' ')}</span></td>
                      <td className="px-4 py-3 text-right">
                        {adh && (
                          <button onClick={() => imprimerRecuCotisationPDF(db, c, adh)} className="inline-flex items-center gap-1 rounded border border-surface-border px-2.5 py-1 text-xs font-medium hover:bg-sidebar">
                            <Printer className="h-3.5 w-3.5" /> Imprimer
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

