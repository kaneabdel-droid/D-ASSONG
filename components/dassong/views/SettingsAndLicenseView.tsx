'use client'

import { useState } from 'react'
import { ShieldCheck, KeyRound, Download, Upload, RotateCcw, Plus, Printer, Pencil, Trash2 } from 'lucide-react'
import type { DAssongDatabase, ReferentielsListes, RoleUtilisateur, UtilisateurLocal } from '@/lib/types'
import { exportEncryptedBackup, importEncryptedBackup } from '@/lib/backup-crypto'
import { createSeedDatabase, getReferentielsListes } from '@/lib/local-db'
import { verifyLicenseKey, type LicenseEvaluation } from '@/lib/license-crypto'
import { imprimerJournalAuditPDF } from '@/lib/documents-pdf'
import {
  inferReferentielFromPays,
  LISTE_REFERENTIELS_ONG,
  PAYS_EXERCICE_LISTE,
  REFERENTIELS_ONG,
  type ReferentielOngCode,
} from '@/lib/referentiels-ong'

export function SettingsAndLicenseView({
  db,
  deviceId,
  licenseEval,
  onActivateLicense,
  onUpdate,
  onReplaceDb,
}: {
  db: DAssongDatabase
  deviceId: string
  licenseEval: LicenseEvaluation
  onActivateLicense: (rawKey: string) => Promise<{ ok: boolean; error?: string }>
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
  onReplaceDb: (next: DAssongDatabase) => void
}) {
  const [orgNom, setOrgNom] = useState(db.organisation.nom)
  const [orgSigle, setOrgSigle] = useState(db.organisation.sigle)
  const [regime, setRegime] = useState<'normal' | 'smt'>(db.organisation.regime_sycebnl)
  const [recepisse, setRecepisse] = useState(db.organisation.numero_recepisse)
  const [orgPays, setOrgPays] = useState(db.organisation.pays || 'Sénégal')
  const [orgRef, setOrgRef] = useState<ReferentielOngCode>(
    db.organisation.referentiel_code || inferReferentielFromPays(db.organisation.pays)
  )
  const [orgDevise, setOrgDevise] = useState(db.organisation.devise || 'FCFA')
  const [orgType, setOrgType] = useState(db.organisation.type_structure || 'association_ong')
  const [orgAdresse, setOrgAdresse] = useState(db.organisation.adresse || '')
  const [orgTel, setOrgTel] = useState(db.organisation.telephone || '')
  const [orgEmail, setOrgEmail] = useState(db.organisation.email || '')

  const [licInput, setLicInput] = useState('')
  const [licMsg, setLicMsg] = useState<string | null>(null)

  const [backupPwd, setBackupPwd] = useState('')
  const [backupMsg, setBackupMsg] = useState<string | null>(null)

  const [fAuditAction, setFAuditAction] = useState('ALL')
  const [fAuditQ, setFAuditQ] = useState('')

  // Gestion des listes & types personnalisables
  const listes = getReferentielsListes(db)
  const [listeCle, setListeCle] = useState<keyof ReferentielsListes>('types_activite')
  const [optLabel, setOptLabel] = useState('')
  const [editOptValue, setEditOptValue] = useState<string | null>(null)

  const saveListeOption = (e: React.FormEvent) => {
    e.preventDefault()
    if (!optLabel.trim()) return
    const current = listes[listeCle]
    if (editOptValue) {
      const nextList = current.map((o) => (o.value === editOptValue ? { ...o, label: optLabel.trim() } : o))
      onUpdate(
        { ...db, referentiels_listes: { ...listes, [listeCle]: nextList } },
        'MODIFICATION',
        'liste_type',
        `${listeCle}: ${optLabel.trim()}`
      )
      setEditOptValue(null)
    } else {
      const val = optLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `opt_${Date.now()}`
      if (current.some((o) => o.value === val)) return
      const nextList = [...current, { value: val, label: optLabel.trim() }]
      onUpdate(
        { ...db, referentiels_listes: { ...listes, [listeCle]: nextList } },
        'CREATION',
        'liste_type',
        `${listeCle}: ${optLabel.trim()}`
      )
    }
    setOptLabel('')
  }

  const [uNom, setUNom] = useState('')
  const [uId, setUId] = useState('')
  const [uTel, setUTel] = useState('')
  const [uRole, setURole] = useState<RoleUtilisateur>('chef_projet')

  const saveOrg = (e: React.FormEvent) => {
    e.preventDefault()
    onUpdate(
      {
        ...db,
        organisation: {
          ...db.organisation,
          nom: orgNom.trim(),
          sigle: orgSigle.trim(),
          regime_sycebnl: regime,
          numero_recepisse: recepisse.trim(),
          pays: orgPays.trim() || 'Sénégal',
          referentiel_code: orgRef,
          devise: orgDevise.trim() || REFERENTIELS_ONG[orgRef].devise,
          type_structure: orgType,
          adresse: orgAdresse.trim(),
          telephone: orgTel.trim(),
          email: orgEmail.trim(),
        },
      },
      'MISE_A_JOUR',
      'organisation',
      `Pays=${orgPays}, Référentiel=${orgRef}, Régime=${regime}`
    )
    setLicMsg('Paramètres de l’organisation enregistrés.')
  }

  const handleApplyLicense = async (e: React.FormEvent) => {
    e.preventDefault()
    setLicMsg(null)
    const check = await verifyLicenseKey(licInput)
    if (!check.valid) {
      setLicMsg(check.error || 'Clé invalide.')
      return
    }
    const res = await onActivateLicense(licInput)
    setLicMsg(res.ok ? 'Licence activée avec succès sur ce poste !' : res.error || 'Erreur activation.')
  }

  const handleExportBackup = async () => {
    if (backupPwd.length < 6) {
      setBackupMsg('Choisissez un mot de passe d’au moins 6 caractères pour chiffrer la sauvegarde.')
      return
    }
    const encrypted = await exportEncryptedBackup(db, backupPwd)
    const blob = new Blob([encrypted], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sauvegarde-dassong-${new Date().toISOString().slice(0, 10)}.dassong-backup`
    a.click()
    URL.revokeObjectURL(url)
    setBackupMsg('Sauvegarde chiffrée AES-256-GCM téléchargée.')
  }

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!backupPwd) {
      setBackupMsg('Saisissez le mot de passe de déchiffrement avant d’importer.')
      return
    }
    try {
      const text = await file.text()
      const restored = await importEncryptedBackup(text, backupPwd)
      onReplaceDb(restored)
      setBackupMsg('Base locale restaurée avec succès !')
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'Échec du déchiffrement.')
    }
  }

  const addUser = (e: React.FormEvent) => {
    e.preventDefault()
    if (!uNom.trim() || !uId.trim()) return
    const item: UtilisateurLocal = {
      id: `u-${Date.now()}`,
      nom_complet: uNom.trim(),
      identifiant: uId.trim(),
      telephone: uTel.trim(),
      role: uRole,
      pin_hash: '0000',
      actif: true,
      created_at: new Date().toISOString().slice(0, 10),
    }
    onUpdate({ ...db, utilisateurs: [...db.utilisateurs, item] }, 'CREATION', 'utilisateur', `${item.identifiant} (${item.role})`)
    setUNom(''); setUId(''); setUTel('')
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Paramètres, Licence Locale & Sécurité</h1>

      {/* Licence locale */}
      <div className="rounded-xl border border-primary/30 bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            <h2 className="font-bold">Licence Locale D-ASSONG (ECDSA P-256)</h2>
          </div>
          <span className="rounded-full bg-accent-clair px-3 py-1 text-xs font-mono font-semibold text-primary">
            Poste : {deviceId}
          </span>
        </div>
        <p className="text-sm text-foreground-muted">
          Statut actuel : <strong className="text-foreground">{licenseEval.state}</strong> · Tarifs officiels :{' '}
          <strong>100 000 FCFA / an</strong> (Annuelle) ou <strong>500 000 FCFA</strong> (Illimitée à vie).
        </p>
        <form onSubmit={handleApplyLicense} className="flex flex-wrap gap-2">
          <input
            value={licInput}
            onChange={(e) => setLicInput(e.target.value)}
            placeholder="Collez votre clé DASG-..."
            className="min-w-[260px] flex-1 rounded-lg border border-surface-border px-3 py-2 font-mono text-sm"
          />
          <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            Activer la clé
          </button>
        </form>
        {licMsg && <p className="text-sm font-medium text-primary">{licMsg}</p>}
      </div>

      {/* Organisation & SYCEBNL */}
      <form onSubmit={saveOrg} className="rounded-xl border border-surface-border bg-surface p-5 space-y-3">
        <h2 className="font-bold">Identité de l’Association / ONG & Pays d’exercice</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Nom officiel de l’organisation</label>
            <input value={orgNom} onChange={(e) => setOrgNom(e.target.value)} placeholder="Nom officiel" className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Sigle</label>
            <input value={orgSigle} onChange={(e) => setOrgSigle(e.target.value)} placeholder="Sigle" className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Type de structure</label>
            <select value={orgType} onChange={(e) => setOrgType(e.target.value as typeof orgType)} className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="association_ong">Association / ONG</option>
              <option value="projet_developpement">Projet / Programme de développement</option>
              <option value="ordre_professionnel">Ordre professionnel</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Pays d’exercice (États financiers)</label>
            <select
              value={orgPays}
              onChange={(e) => {
                const nextPays = e.target.value
                setOrgPays(nextPays)
                const nextRef = inferReferentielFromPays(nextPays)
                setOrgRef(nextRef)
                setOrgDevise(REFERENTIELS_ONG[nextRef].devise)
              }}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            >
              {PAYS_EXERCICE_LISTE.map((p) => (
                <option key={p.pays} value={p.pays}>{p.pays}</option>
              ))}
              {!PAYS_EXERCICE_LISTE.some((p) => p.pays === orgPays) && (
                <option value={orgPays}>{orgPays}</option>
              )}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Référentiel comptable</label>
            <select
              value={orgRef}
              onChange={(e) => {
                const nextRef = e.target.value as ReferentielOngCode
                setOrgRef(nextRef)
                setOrgDevise(REFERENTIELS_ONG[nextRef].devise)
              }}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            >
              {LISTE_REFERENTIELS_ONG.map((r) => (
                <option key={r.code} value={r.code}>{r.pays} — {r.nomCourt}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Régime comptable</label>
            <select value={regime} onChange={(e) => setRegime(e.target.value as 'normal' | 'smt')} className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="normal">Système Normal</option>
              <option value="smt">SMT (Minimal Trésorerie)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Devise</label>
            <input value={orgDevise} onChange={(e) => setOrgDevise(e.target.value)} placeholder="FCFA, MAD, MRU..." className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-foreground-muted">N° Récépissé / Agrément / NIF</label>
            <input value={recepisse} onChange={(e) => setRecepisse(e.target.value)} placeholder="N° Récépissé / Agrément" className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Adresse complète</label>
            <input value={orgAdresse} onChange={(e) => setOrgAdresse(e.target.value)} placeholder="Adresse complète" className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Téléphone</label>
            <input value={orgTel} onChange={(e) => setOrgTel(e.target.value)} placeholder="Téléphone" className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Email</label>
            <input type="email" value={orgEmail} onChange={(e) => setOrgEmail(e.target.value)} placeholder="Email officiel" className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </div>
          <div className="flex items-end">
            <button className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              Enregistrer
            </button>
          </div>
        </div>
      </form>

      {/* Sauvegarde chiffrée AES-256-GCM */}
      <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-success" />
          <h2 className="font-bold">Sauvegarde Chiffrée AES-256-GCM (.dassong-backup)</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="password"
            value={backupPwd}
            onChange={(e) => setBackupPwd(e.target.value)}
            placeholder="Mot de passe de chiffrement"
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <button onClick={handleExportBackup} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            <Download className="h-4 w-4" /> Exporter sauvegarde
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-surface-border px-4 py-2 text-sm font-medium hover:bg-sidebar">
            <Upload className="h-4 w-4" /> Restaurer fichier
            <input type="file" accept=".dassong-backup,.json" onChange={handleImportBackup} className="hidden" />
          </label>
          <button
            onClick={() => onReplaceDb(createSeedDatabase())}
            className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 px-3 py-2 text-xs font-medium text-danger hover:bg-danger/10"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser données démo
          </button>
        </div>
        {backupMsg && <p className="text-sm text-primary">{backupMsg}</p>}
      </div>

      {/* Équipe RBAC */}
      <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-3">
        <h2 className="font-bold">Équipe & Contrôle d’Accès (RBAC)</h2>
        <form onSubmit={addUser} className="grid gap-3 sm:grid-cols-5">
          <input value={uNom} onChange={(e) => setUNom(e.target.value)} placeholder="Nom complet *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input value={uId} onChange={(e) => setUId(e.target.value)} placeholder="Identifiant *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <input value={uTel} onChange={(e) => setUTel(e.target.value)} placeholder="Téléphone" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          <select value={uRole} onChange={(e) => setURole(e.target.value as RoleUtilisateur)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            <option value="admin">Administrateur</option>
            <option value="direction">Direction</option>
            <option value="comptable">Comptable / RAF</option>
            <option value="chef_projet">Chef de Projet</option>
            <option value="agent_terrain">Agent de Terrain</option>
            <option value="bailleur_lecture">Bailleur (Lecture seule)</option>
          </select>
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <Plus className="h-4 w-4" /> Ajouter
          </button>
        </form>
        <div className="divide-y divide-surface-border text-sm">
          {db.utilisateurs.map((u) => (
            <div key={u.id} className="flex items-center justify-between py-2">
              <div>
                <span className="font-medium">{u.nom_complet}</span>
                <span className="ml-2 font-mono text-xs text-foreground-muted">@{u.identifiant} · {u.telephone}</span>
              </div>
              <span className="rounded-full bg-accent-clair px-2.5 py-0.5 text-xs font-semibold text-primary">{u.role}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Listes & Types Personnalisables */}
      <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="font-bold">Personnalisation des Listes & Types (Ajouter / Modifier)</h2>
          <p className="text-xs text-foreground-muted">
            Ajoutez ou renommez les types d’activités, bénéficiaires, partenaires, stocks, donateurs et investissements.
          </p>
        </div>
        <form onSubmit={saveListeOption} className="grid gap-3 sm:grid-cols-4">
          <select value={listeCle} onChange={(e) => { setListeCle(e.target.value as keyof ReferentielsListes); setEditOptValue(null); setOptLabel('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
            <option value="types_activite">Types d’activités</option>
            <option value="types_beneficiaire">Types de bénéficiaires</option>
            <option value="types_partenaire">Types de partenaires</option>
            <option value="types_stock">Types / catégories de stocks</option>
            <option value="types_donateur">Types de donateurs</option>
            <option value="types_investissement">Types d’investissements</option>
          </select>
          <input value={optLabel} onChange={(e) => setOptLabel(e.target.value)} placeholder="Libellé du type *" required className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          <div className="flex gap-2">
            <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              <Plus className="h-4 w-4" /> {editOptValue ? 'Modifier' : 'Ajouter'}
            </button>
            {editOptValue && (
              <button type="button" onClick={() => { setEditOptValue(null); setOptLabel('') }} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                Annuler
              </button>
            )}
          </div>
        </form>
        <div className="flex flex-wrap gap-2">
          {listes[listeCle].map((opt) => (
            <div key={opt.value} className="inline-flex items-center gap-2 rounded-lg border border-surface-border bg-sidebar px-3 py-1.5 text-xs">
              <span className="font-medium">{opt.label}</span>
              <button type="button" onClick={() => { setEditOptValue(opt.value); setOptLabel(opt.label) }} title="Modifier" className="text-primary">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextList = listes[listeCle].filter((x) => x.value !== opt.value)
                  if (nextList.length === 0) return
                  onUpdate({ ...db, referentiels_listes: { ...listes, [listeCle]: nextList } }, 'SUPPRESSION', 'liste_type', `${listeCle}: ${opt.label}`)
                }}
                title="Supprimer"
                className="text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Journal d'audit */}
      {(() => {
        const actionsUniques = Array.from(new Set(db.journal_audit.map((a) => a.action)))
        const auditFiltre = db.journal_audit.filter((a) => {
          if (fAuditAction !== 'ALL' && a.action !== fAuditAction) return false
          if (fAuditQ.trim()) {
            const q = fAuditQ.trim().toLowerCase()
            if (!`${a.action} ${a.entite} ${a.details} ${a.acteur_nom}`.toLowerCase().includes(q)) return false
          }
          return true
        })
        return (
          <div className="rounded-xl border border-surface-border bg-surface p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Journal d’Audit Immuable ({auditFiltre.length} / {db.journal_audit.length})</h2>
              <div className="flex flex-wrap items-center gap-2">
                <select value={fAuditAction} onChange={(e) => setFAuditAction(e.target.value)} className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs">
                  <option value="ALL">Toutes actions</option>
                  {actionsUniques.map((act) => <option key={act} value={act}>{act}</option>)}
                </select>
                <input value={fAuditQ} onChange={(e) => setFAuditQ(e.target.value)} placeholder="Filtrer entité, détails..." className="rounded-lg border border-surface-border px-2.5 py-1.5 text-xs" />
                <button
                  type="button"
                  onClick={() => imprimerJournalAuditPDF(db, auditFiltre)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-1.5 text-xs font-semibold hover:bg-sidebar"
                >
                  <Printer className="h-3.5 w-3.5" /> Imprimer (PDF)
                </button>
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto divide-y divide-surface-border text-xs">
              {auditFiltre.slice(0, 100).map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2">
                  <div>
                    <span className="font-mono font-semibold text-primary">{a.action}</span>{' '}
                    <span className="font-medium">[{a.entite}]</span> {a.details}
                  </div>
                  <span className="text-foreground-muted">{a.created_at.slice(0, 16).replace('T', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        )
      })()}
    </div>
  )
}

