'use client'

import { useState } from 'react'
import { Download, Paperclip, Pencil, Plus, Printer, Trash2 } from 'lucide-react'
import type { Activite, AttributionBeneficiaire, Beneficiaire, DAssongDatabase } from '@/lib/types'
import { calculerDotationsEntiteEtBeneficiaires, construireRegistreQuiRecoitQuoi, exporterRapportActivitesEtFinancierPDF } from '@/lib/reports-pdf'
import { formatMontantEspace } from '@/lib/format'
import { calculerTrancheAge, imprimerListeActivitesPDF, imprimerListeBeneficiairesPDF } from '@/lib/documents-pdf'

export function OperationsAndImpactView({
  mode,
  db,
  onUpdate,
}: {
  mode: 'activites' | 'beneficiaires' | 'rapports'
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const fmt = (n: number) => formatMontantEspace(n, db.organisation.devise)

  // Activités
  const [editActId, setEditActId] = useState<string | null>(null)
  const [actType, setActType] = useState<Activite['type_activite']>('formation')
  const [actTitre, setActTitre] = useState('')
  const [actLieu, setActLieu] = useState('')
  const [actFormateur, setActFormateur] = useState('')
  const [actBudget, setActBudget] = useState('')
  const [actPrevus, setActPrevus] = useState('')
  const [actReels, setActReels] = useState('')
  const [actListeNom, setActListeNom] = useState('')
  const [actListeType, setActListeType] = useState<'pdf' | 'png' | undefined>(undefined)
  const [actListeData, setActListeData] = useState('')
  const [actListeErr, setActListeErr] = useState<string | null>(null)
  const [actBenefId, setActBenefId] = useState('')

  // Attributions directes (Qui reçoit Quoi · Combien · Quand)
  const [attBenId, setAttBenId] = useState(db.beneficiaires[0]?.id || '')
  const [attProjId, setAttProjId] = useState(db.projets[0]?.id || '')
  const [attCat, setAttCat] = useState<AttributionBeneficiaire['categorie']>('fonds_roulement')
  const [attLibelle, setAttLibelle] = useState('')
  const [attQte, setAttQte] = useState('1')
  const [attMontant, setAttMontant] = useState('')
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10))

  const handleListeParticipantsFile = async (file: File | undefined) => {
    if (!file) return
    setActListeErr(null)
    const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPng && !isPdf) {
      setActListeErr('Format accepté uniquement : PDF ou PNG (format réduit).')
      return
    }
    if (isPng) {
      try {
        const imgUrl = URL.createObjectURL(file)
        const img = new Image()
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = () => reject(new Error('Image PNG invalide'))
          img.src = imgUrl
        })
        const maxW = 900
        const scale = img.width > maxW ? maxW / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          const reducedData = canvas.toDataURL('image/png')
          setActListeNom(file.name)
          setActListeType('png')
          setActListeData(reducedData)
        }
        URL.revokeObjectURL(imgUrl)
      } catch {
        setActListeErr('Impossible de compresser l’image PNG.')
      }
      return
    }
    if (file.size > 600 * 1024) {
      setActListeErr('Le fichier PDF doit être en format réduit (≤ 600 Ko).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setActListeNom(file.name)
      setActListeType('pdf')
      setActListeData(String(reader.result || ''))
    }
    reader.readAsDataURL(file)
  }

  // Bénéficiaires
  const [editBenId, setEditBenId] = useState<string | null>(null)
  const [benNom, setBenNom] = useState('')
  const [benType, setBenType] = useState<Beneficiaire['type_beneficiaire']>('individu')
  const [benGenre, setBenGenre] = useState<Beneficiaire['genre']>('F')
  const [benAge, setBenAge] = useState('')
  const [benTel, setBenTel] = useState('')
  const [benLoc, setBenLoc] = useState('')

  const saveActivite = (e: React.FormEvent) => {
    e.preventDefault()
    if (!actTitre.trim()) return
    if (editActId) {
      onUpdate(
        {
          ...db,
          activites: db.activites.map((a) =>
            a.id === editActId
              ? {
                ...a,
                type_activite: actType,
                titre: actTitre.trim(),
                lieu: actLieu.trim() || 'Siège',
                formateur_coach: actFormateur.trim() || 'Interne',
                budget_alloue: Number(actBudget || 0),
                nb_participants_prevus: Number(actPrevus || 0),
                nb_participants_reels: Number(actReels || 0),
                ...(actListeData
                  ? { liste_participants_nom: actListeNom, liste_participants_type: actListeType, liste_participants_data: actListeData }
                  : {}),
                beneficiaire_ids: actBenefId ? [actBenefId] : a.beneficiaire_ids,
              }
              : a
          ),
        },
        'MODIFICATION',
        'activite',
        actTitre.trim()
      )
      setEditActId(null)
    } else {
      const item: Activite = {
        id: `act-${Date.now()}`,
        projet_id: db.projets[0]?.id || '',
        code: `ACT-${db.activites.length + 1}`,
        type_activite: actType,
        titre: actTitre.trim(),
        lieu: actLieu.trim() || 'Siège',
        date_debut: new Date().toISOString().slice(0, 10),
        date_fin: new Date().toISOString().slice(0, 10),
        formateur_coach: actFormateur.trim() || 'Interne',
        budget_alloue: Number(actBudget || 0),
        cout_reel: 0,
        nb_participants_prevus: Number(actPrevus || 20),
        nb_participants_reels: Number(actReels || 0),
        statut: 'planifiee',
        compte_rendu: '',
        ...(actListeData
          ? { liste_participants_nom: actListeNom, liste_participants_type: actListeType, liste_participants_data: actListeData }
          : {}),
        ...(actBenefId ? { beneficiaire_ids: [actBenefId] } : {}),
      }
      onUpdate({ ...db, activites: [item, ...db.activites] }, 'CREATION', 'activite', `${item.type_activite} — ${item.titre}`)
    }
    setActTitre(''); setActLieu(''); setActFormateur(''); setActBudget(''); setActPrevus(''); setActReels('')
    setActListeNom(''); setActListeType(undefined); setActListeData(''); setActListeErr(null); setActBenefId('')
  }

  const saveBeneficiaire = (e: React.FormEvent) => {
    e.preventDefault()
    if (!benNom.trim()) return
    if (editBenId) {
      onUpdate(
        {
          ...db,
          beneficiaires: db.beneficiaires.map((b) =>
            b.id === editBenId
              ? {
                ...b,
                nom_complet: benNom.trim(),
                type_beneficiaire: benType,
                genre: benGenre,
                age: benAge ? Number(benAge) : undefined,
                telephone: benTel.trim(),
                localite: benLoc.trim(),
              }
              : b
          ),
        },
        'MODIFICATION',
        'beneficiaire',
        benNom.trim()
      )
      setEditBenId(null)
    } else {
      const item: Beneficiaire = {
        id: `ben-${Date.now()}`,
        projet_id: db.projets[0]?.id || '',
        code: `BEN-${String(db.beneficiaires.length + 1).padStart(3, '0')}`,
        nom_complet: benNom.trim(),
        type_beneficiaire: benType,
        genre: benGenre,
        age: benAge ? Number(benAge) : undefined,
        telephone: benTel.trim(),
        localite: benLoc.trim(),
        vulnerabilite: '',
        date_inscription: new Date().toISOString().slice(0, 10),
        statut: 'actif',
      }
      onUpdate({ ...db, beneficiaires: [item, ...db.beneficiaires] }, 'CREATION', 'beneficiaire', item.nom_complet)
    }
    setBenNom(''); setBenAge(''); setBenTel(''); setBenLoc('')
  }

  if (mode === 'activites') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Activités — Formations, Accompagnements & Coaching</h1>
          <button
            onClick={() => imprimerListeActivitesPDF(db)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Printer className="h-4 w-4" /> Imprimer liste (PDF)
          </button>
        </div>
        <form onSubmit={saveActivite} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <select value={actType} onChange={(e) => setActType(e.target.value as Activite['type_activite'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="formation">Formation</option>
              <option value="accompagnement">Accompagnement</option>
              <option value="coaching">Coaching</option>
              <option value="atelier">Atelier</option>
              <option value="sensibilisation">Sensibilisation</option>
              <option value="distribution">Distribution</option>
            </select>
            <input value={actTitre} onChange={(e) => setActTitre(e.target.value)} placeholder="Titre de l’activité *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <input value={actLieu} onChange={(e) => setActLieu(e.target.value)} placeholder="Lieu" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={actFormateur} onChange={(e) => setActFormateur(e.target.value)} placeholder="Formateur / Coach" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={actBudget} onChange={(e) => setActBudget(e.target.value)} placeholder="Budget" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={actPrevus} onChange={(e) => setActPrevus(e.target.value)} placeholder="Participants prévus" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input type="number" value={actReels} onChange={(e) => setActReels(e.target.value)} placeholder="Participants réels" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <select value={actBenefId} onChange={(e) => setActBenefId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="">Bénéficiaire principal (optionnel)</option>
              {db.beneficiaires.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.nom_complet}</option>)}
            </select>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-primary/50 bg-accent-clair/20 px-3 py-2 text-xs font-medium text-primary hover:bg-accent-clair/40 sm:col-span-2">
              <Paperclip className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{actListeNom ? `Joint : ${actListeNom}` : 'Joindre liste participants (PDF/PNG réduit)'}</span>
              <input type="file" accept=".pdf,.png,application/pdf,image/png" onChange={(e) => handleListeParticipantsFile(e.target.files?.[0])} className="hidden" />
            </label>
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> {editActId ? 'Mettre à jour' : 'Planifier'}
            </button>
            {editActId && (
              <button type="button" onClick={() => { setEditActId(null); setActTitre(''); setActListeNom(''); setActListeData(''); setActListeType(undefined) }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                Annuler
              </button>
            )}
          </div>
          {actListeErr && <p className="mt-2 text-xs font-medium text-danger">{actListeErr}</p>}
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Titre</th>
                <th className="px-4 py-3">Formateur / Coach</th>
                <th className="px-4 py-3 text-right">Participants</th>
                <th className="px-4 py-3 text-right">Budget</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.activites.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-primary">{a.code}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-accent-clair px-2 py-0.5 text-xs font-medium text-primary">{a.type_activite}</span></td>
                  <td className="px-4 py-3 font-medium">{a.titre} <span className="block text-xs text-foreground-muted">{a.lieu} · {a.date_debut}</span></td>
                  <td className="px-4 py-3">{a.formateur_coach}</td>
                  <td className="px-4 py-3 text-right">
                    {a.nb_participants_reels} / {a.nb_participants_prevus}
                    {a.liste_participants_data && (
                      <a
                        href={a.liste_participants_data}
                        download={a.liste_participants_nom || `participants-${a.code}.${a.liste_participants_type || 'pdf'}`}
                        className="mt-1 inline-flex items-center gap-1 rounded bg-accent-clair px-2 py-0.5 text-[11px] font-semibold text-primary hover:underline"
                      >
                        <Paperclip className="h-3 w-3" /> Liste ({(a.liste_participants_type || 'pdf').toUpperCase()})
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{fmt(a.budget_alloue)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={a.statut}
                      onChange={(e) => {
                        const st = e.target.value as Activite['statut']
                        onUpdate({ ...db, activites: db.activites.map((x) => (x.id === a.id ? { ...x, statut: st } : x)) }, 'STATUT', 'activite', `${a.code} -> ${st}`)
                      }}
                      className="rounded border border-surface-border px-2 py-1 text-xs"
                    >
                      <option value="planifiee">Planifiée</option>
                      <option value="en_cours">En cours</option>
                      <option value="realisee">Réalisée</option>
                      <option value="annulee">Annulée</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditActId(a.id); setActType(a.type_activite); setActTitre(a.titre); setActLieu(a.lieu);
                          setActFormateur(a.formateur_coach); setActBudget(String(a.budget_alloue)); setActPrevus(String(a.nb_participants_prevus)); setActReels(String(a.nb_participants_reels))
                        }}
                        className="text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => onUpdate({ ...db, activites: db.activites.filter((x) => x.id !== a.id) }, 'SUPPRESSION', 'activite', a.code)} className="text-danger">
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

  if (mode === 'beneficiaires') {
    const registre = construireRegistreQuiRecoitQuoi(db)
    const addAttribution = (e: React.FormEvent) => {
      e.preventDefault()
      if (!attBenId || !attLibelle.trim()) return
      const item: AttributionBeneficiaire = {
        id: `att-${Date.now()}`,
        date_attribution: attDate || new Date().toISOString().slice(0, 10),
        beneficiaire_id: attBenId,
        projet_id: attProjId || db.projets[0]?.id || '',
        categorie: attCat,
        libelle: attLibelle.trim(),
        quantite: Number(attQte || 1),
        montant: Number(attMontant || 0),
        reference: `ATT-${(db.attributions?.length || 0) + 1}`,
      }
      onUpdate(
        { ...db, attributions: [item, ...(db.attributions || [])] },
        'ATTRIBUTION',
        'beneficiaire',
        `${item.libelle} (${fmt(item.montant)})`
      )
      setAttLibelle(''); setAttMontant(''); setAttQte('1')
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Bénéficiaires & Suivi d’Impact (Genre & Âge)</h1>
          <button
            onClick={() => imprimerListeBeneficiairesPDF(db)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Printer className="h-4 w-4" /> Imprimer liste (PDF)
          </button>
        </div>
        <form onSubmit={saveBeneficiaire} className="rounded-xl border border-surface-border bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <input value={benNom} onChange={(e) => setBenNom(e.target.value)} placeholder="Nom complet / Groupement *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <select value={benType} onChange={(e) => setBenType(e.target.value as Beneficiaire['type_beneficiaire'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="individu">Individu</option>
              <option value="menage">Ménage</option>
              <option value="groupement">Groupement</option>
              <option value="cooperative">Coopérative</option>
              <option value="ecole">École</option>
              <option value="centre_sante">Centre de santé</option>
            </select>
            <select value={benGenre} onChange={(e) => setBenGenre(e.target.value as Beneficiaire['genre'])} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="F">Féminin / Femmes</option>
              <option value="M">Masculin</option>
              <option value="Mixte">Mixte</option>
            </select>
            <input type="number" min={0} max={120} value={benAge} onChange={(e) => setBenAge(e.target.value)} placeholder="Âge (ans)" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={benTel} onChange={(e) => setBenTel(e.target.value)} placeholder="Téléphone" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={benLoc} onChange={(e) => setBenLoc(e.target.value)} placeholder="Localité" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" /> {editBenId ? 'Mettre à jour' : 'Inscrire'}
            </button>
            {editBenId && (
              <button type="button" onClick={() => { setEditBenId(null); setBenNom(''); setBenAge('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                Annuler
              </button>
            )}
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-border bg-sidebar text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Nom / Entité</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Genre</th>
                <th className="px-4 py-3">Âge / Tranche</th>
                <th className="px-4 py-3">Localité</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {db.beneficiaires.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-primary">{b.code}</td>
                  <td className="px-4 py-3 font-medium">{b.nom_complet}</td>
                  <td className="px-4 py-3">{b.type_beneficiaire}</td>
                  <td className="px-4 py-3">{b.genre}</td>
                  <td className="px-4 py-3 text-xs">
                    {b.age != null ? <strong>{b.age} ans</strong> : '—'} · <span className="text-foreground-muted">{calculerTrancheAge(b.age, db.tranches_age)}</span>
                  </td>
                  <td className="px-4 py-3">{b.localite}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditBenId(b.id); setBenNom(b.nom_complet); setBenType(b.type_beneficiaire);
                          setBenGenre(b.genre); setBenAge(b.age != null ? String(b.age) : ''); setBenTel(b.telephone); setBenLoc(b.localite)
                        }}
                        className="text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => onUpdate({ ...db, beneficiaires: db.beneficiaires.filter((x) => x.id !== b.id) }, 'SUPPRESSION', 'beneficiaire', b.code)} className="text-danger">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Registre Qui reçoit Quoi · Combien · Quand */}
        <div className="rounded-xl border border-primary/25 bg-surface p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-primary">Suivi des Attributions — Qui reçoit Quoi · Combien · Quand</h2>
            <p className="text-xs text-foreground-muted">
              Liaison consolidée entre destinataires/bénéficiaires et Investissements, Fonds de roulement, Dons, Demandes de fonds & Activités.
            </p>
          </div>
          <form onSubmit={addAttribution} className="grid gap-3 sm:grid-cols-6">
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-xs" />
            <select value={attBenId} onChange={(e) => setAttBenId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-xs">
              {db.beneficiaires.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.nom_complet}</option>)}
            </select>
            <select value={attProjId} onChange={(e) => setAttProjId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-xs">
              {db.projets.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
            </select>
            <select value={attCat} onChange={(e) => setAttCat(e.target.value as AttributionBeneficiaire['categorie'])} className="rounded-lg border border-surface-border px-3 py-2 text-xs">
              <option value="fonds_roulement">Fonds de roulement</option>
              <option value="investissement">Investissement / Équipement</option>
              <option value="don">Don / Kit</option>
              <option value="activite">Activité / Coaching</option>
              <option value="autre">Autre appui</option>
            </select>
            <input value={attLibelle} onChange={(e) => setAttLibelle(e.target.value)} placeholder="Quoi ? (objet/kit) *" required className="rounded-lg border border-surface-border px-3 py-2 text-xs" />
            <div className="flex gap-2">
              <input type="number" value={attMontant} onChange={(e) => setAttMontant(e.target.value)} placeholder="Combien ?" required className="w-full rounded-lg border border-surface-border px-3 py-2 text-xs" />
              <button className="inline-flex items-center justify-center rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-lg border border-surface-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-border bg-sidebar uppercase text-foreground-muted">
                <tr>
                  <th className="px-3 py-2">Quand (Date)</th>
                  <th className="px-3 py-2">Qui (Destinataire)</th>
                  <th className="px-3 py-2">Prog. / Projet</th>
                  <th className="px-3 py-2">Nature</th>
                  <th className="px-3 py-2">Quoi (Libellé)</th>
                  <th className="px-3 py-2 text-right">Combien (Montant)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {registre.map((r, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2">{r.date}</td>
                    <td className="px-3 py-2 font-medium">{r.destinataire} <span className="ml-1 rounded bg-sidebar px-1.5 py-0.5 text-[10px] text-foreground-muted">{r.typeDestinataire}</span></td>
                    <td className="px-3 py-2 font-mono">{r.programme} / {r.projet}</td>
                    <td className="px-3 py-2">{r.categorie}</td>
                    <td className="px-3 py-2">{r.libelle}</td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmt(r.montant)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  // Rapports PDF
  const totalBudget = db.lignes_budgetaires.reduce((s, l) => s + l.montant_prevu, 0)
  const totalDecaisse = db.lignes_budgetaires.reduce((s, l) => s + l.montant_decaisse, 0)
  const femmesPct = db.beneficiaires.length
    ? Math.round((db.beneficiaires.filter((b) => b.genre === 'F').length / db.beneficiaires.length) * 100)
    : 0
  const nbJeunes = db.beneficiaires.filter((b) => b.age != null && b.age <= 35).length
  const jeunesPct = db.beneficiaires.length ? Math.round((nbJeunes / db.beneficiaires.length) * 100) : 0
  const glob = calculerDotationsEntiteEtBeneficiaires(db)
  const fmtPct = (v: number, tot: number) => `${fmt(v)} (${tot > 0 ? Math.round((v / tot) * 100) : 0}%)`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Rapports d’Activités & Financiers</h1>
          <p className="text-sm text-foreground-muted">Synthèse exécutive pour Conseils d’Administration, Assemblées Générales et Bailleurs.</p>
        </div>
        <button
          onClick={() => exporterRapportActivitesEtFinancierPDF(db)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Download className="h-4 w-4" /> Télécharger Rapport Complet (PDF)
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5">
          <div className="text-xs uppercase text-foreground-muted">Taux d’absorption budgétaire</div>
          <div className="mt-2 text-3xl font-bold text-primary">{totalBudget ? Math.round((totalDecaisse / totalBudget) * 100) : 0}%</div>
          <p className="mt-1 text-xs text-foreground-muted">{fmt(totalDecaisse)} sur {fmt(totalBudget)}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5">
          <div className="text-xs uppercase text-foreground-muted">Part des bénéficiaires Femmes / F</div>
          <div className="mt-2 text-3xl font-bold text-secondary">{femmesPct}%</div>
          <p className="mt-1 text-xs text-foreground-muted">sur {db.beneficiaires.length} bénéficiaires actifs</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5">
          <div className="text-xs uppercase text-foreground-muted">Part des bénéficiaires Jeunes (≤ 35 ans)</div>
          <div className="mt-2 text-3xl font-bold text-primary">{jeunesPct}%</div>
          <p className="mt-1 text-xs text-foreground-muted">{nbJeunes} / {db.beneficiaires.length} bénéficiaires</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5">
          <div className="text-xs uppercase text-foreground-muted">Immobilisations nettes</div>
          <div className="mt-2 text-3xl font-bold">
            {fmt(db.investissements.reduce((s, i) => s + Math.max(0, i.valeur_origine - i.amortissement_cumule), 0))}
          </div>
          <p className="mt-1 text-xs text-foreground-muted">{db.investissements.length} équipements suivis</p>
        </div>
      </div>

      {/* Synthèse Globale : Investissements, Fonds de roulement & Autres (Entité vs Bénéficiaires) */}
      <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
        <h2 className="font-bold text-primary">Synthèse Globale — Investissements, Fonds de roulement & Autres (Entité vs Bénéficiaires)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          <div className="rounded-lg border border-surface-border p-4">
            <div className="text-xs uppercase text-foreground-muted">Total pour l’Entité</div>
            <div className="mt-1 text-xl font-bold text-primary">{fmtPct(glob.entiteTotal, glob.totalGlobal)}</div>
            <div className="mt-2 space-y-1 text-xs text-foreground-muted">
              <div>Investissements : <strong>{fmtPct(glob.entiteInvestissements, glob.totalGlobal)}</strong></div>
              <div>Fonds de roulement : <strong>{fmtPct(glob.entiteFondsRoulement, glob.totalGlobal)}</strong></div>
              <div>Autres : <strong>{fmtPct(glob.entiteAutres, glob.totalGlobal)}</strong></div>
            </div>
          </div>
          <div className="rounded-lg border border-surface-border p-4">
            <div className="text-xs uppercase text-foreground-muted">Total pour les Bénéficiaires</div>
            <div className="mt-1 text-xl font-bold text-success">{fmtPct(glob.benefTotal, glob.totalGlobal)}</div>
            <div className="mt-2 space-y-1 text-xs text-foreground-muted">
              <div>Investissements : <strong>{fmtPct(glob.benefInvestissements, glob.totalGlobal)}</strong></div>
              <div>Fonds de roulement : <strong>{fmtPct(glob.benefFondsRoulement, glob.totalGlobal)}</strong></div>
              <div>Autres : <strong>{fmtPct(glob.benefAutres, glob.totalGlobal)}</strong></div>
            </div>
          </div>
          <div className="rounded-lg border border-primary/30 bg-accent-clair/30 p-4">
            <div className="text-xs uppercase text-primary font-semibold">Total Global Consolidé</div>
            <div className="mt-1 text-xl font-bold text-primary">{fmt(glob.totalGlobal)} (100%)</div>
            <div className="mt-2 space-y-1 text-xs text-foreground-muted">
              <div>Investissements : <strong>{fmtPct(glob.entiteInvestissements + glob.benefInvestissements, glob.totalGlobal)}</strong></div>
              <div>Fonds de roulement : <strong>{fmtPct(glob.entiteFondsRoulement + glob.benefFondsRoulement, glob.totalGlobal)}</strong></div>
              <div>Autres : <strong>{fmtPct(glob.entiteAutres + glob.benefAutres, glob.totalGlobal)}</strong></div>
            </div>
          </div>
        </div>
      </div>

      {/* Par Programme */}
      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface p-5 space-y-3">
        <h2 className="font-bold text-primary">Répartition par Programme (Montants & %)</h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-surface-border bg-sidebar uppercase text-foreground-muted">
            <tr>
              <th className="px-3 py-2">Programme</th>
              <th className="px-3 py-2 text-right">Ent. Inv.</th>
              <th className="px-3 py-2 text-right">Ent. FR</th>
              <th className="px-3 py-2 text-right">Ent. Autres</th>
              <th className="px-3 py-2 text-right">Bén. Inv.</th>
              <th className="px-3 py-2 text-right">Bén. FR</th>
              <th className="px-3 py-2 text-right">Bén. Autres</th>
              <th className="px-3 py-2 text-right">Total (% Global)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {db.programmes.map((prog) => {
              const pids = db.projets.filter((p) => p.programme_id === prog.id).map((p) => p.id)
              const d = calculerDotationsEntiteEtBeneficiaires(db, pids)
              return (
                <tr key={prog.id}>
                  <td className="px-3 py-2 font-medium">{prog.code} — {prog.nom}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.entiteInvestissements, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.entiteFondsRoulement, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.entiteAutres, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.benefInvestissements, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.benefFondsRoulement, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.benefAutres, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtPct(d.totalGlobal, glob.totalGlobal)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Par Projet */}
      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface p-5 space-y-3">
        <h2 className="font-bold text-primary">Répartition par Projet (Montants & %)</h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-surface-border bg-sidebar uppercase text-foreground-muted">
            <tr>
              <th className="px-3 py-2">Projet</th>
              <th className="px-3 py-2 text-right">Ent. Inv.</th>
              <th className="px-3 py-2 text-right">Ent. FR</th>
              <th className="px-3 py-2 text-right">Ent. Autres</th>
              <th className="px-3 py-2 text-right">Bén. Inv.</th>
              <th className="px-3 py-2 text-right">Bén. FR</th>
              <th className="px-3 py-2 text-right">Bén. Autres</th>
              <th className="px-3 py-2 text-right">Total (% Global)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {db.projets.map((pr) => {
              const d = calculerDotationsEntiteEtBeneficiaires(db, [pr.id])
              return (
                <tr key={pr.id}>
                  <td className="px-3 py-2 font-medium">{pr.code} — {pr.nom}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.entiteInvestissements, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.entiteFondsRoulement, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.entiteAutres, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.benefInvestissements, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.benefFondsRoulement, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(d.benefAutres, d.totalGlobal)}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtPct(d.totalGlobal, glob.totalGlobal)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Qui reçoit Quoi · Combien · Quand */}
      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface p-5 space-y-3">
        <h2 className="font-bold text-primary">Traçabilité des Allocations — Qui reçoit Quoi · Combien · Quand</h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-surface-border bg-sidebar uppercase text-foreground-muted">
            <tr>
              <th className="px-3 py-2">Quand</th>
              <th className="px-3 py-2">Qui (Destinataire)</th>
              <th className="px-3 py-2">Prog. / Projet</th>
              <th className="px-3 py-2">Nature</th>
              <th className="px-3 py-2">Quoi</th>
              <th className="px-3 py-2 text-right">Combien</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {construireRegistreQuiRecoitQuoi(db).slice(0, 30).map((r, idx) => (
              <tr key={idx}>
                <td className="px-3 py-2">{r.date}</td>
                <td className="px-3 py-2 font-medium">{r.destinataire}</td>
                <td className="px-3 py-2 font-mono">{r.programme} / {r.projet}</td>
                <td className="px-3 py-2">{r.categorie}</td>
                <td className="px-3 py-2">{r.libelle}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmt(r.montant)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
