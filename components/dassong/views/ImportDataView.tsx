'use client'

import { useState } from 'react'
import { CheckCircle2, Download, FileSpreadsheet, Upload, AlertTriangle } from 'lucide-react'
import { parseImportFile, type ParsedImportData } from '@/lib/import-parser'
import type {
  Adherent,
  ArticleStock,
  Beneficiaire,
  DAssongDatabase,
  Donateur,
  EcritureComptable,
  LigneBilanOuverture,
  MouvementTresorerie,
  PersonnelMembre,
} from '@/lib/types'

type ImportTarget =
  | 'ecritures_comptables'
  | 'bilan_ouverture'
  | 'mouvements_tresorerie'
  | 'beneficiaires'
  | 'adherents'
  | 'donateurs'
  | 'personnel'
  | 'stocks'

interface FieldDef {
  key: string
  label: string
  aliases: string[]
  required?: boolean
}

const TARGET_CONFIG: Record<ImportTarget, { label: string; fields: FieldDef[]; sampleCsv: string }> = {
  ecritures_comptables: {
    label: 'Écritures Comptables (Journal / À-Nouveaux)',
    fields: [
      { key: 'date', label: 'Date (AAAA-MM-JJ)', aliases: ['date', 'date_ecriture'] },
      { key: 'journal', label: 'Journal (AN/BQ/CA/AC/VT/OD)', aliases: ['journal', 'jnl'] },
      { key: 'compte', label: 'Compte SYCEBNL *', aliases: ['compte', 'compte_sycebnl', 'numero_compte'], required: true },
      { key: 'libelle_compte', label: 'Libellé compte', aliases: ['libelle_compte', 'intitule_compte'] },
      { key: 'libelle', label: 'Libellé écriture', aliases: ['libelle', 'libelle_ecriture', 'description', 'objet'] },
      { key: 'debit', label: 'Débit', aliases: ['debit', 'mt_debit'] },
      { key: 'credit', label: 'Crédit', aliases: ['credit', 'mt_credit'] },
    ],
    sampleCsv: 'date;journal;compte;libelle_compte;libelle;debit;credit\n2026-01-01;AN;101;Fonds associatifs;Report à nouveau;0;5000000\n2026-01-01;AN;521;Banque;Solde ouverture;5000000;0\n',
  },
  bilan_ouverture: {
    label: 'Bilan d’Ouverture (Actif & Passif)',
    fields: [
      { key: 'cote', label: 'Côté (actif / passif) *', aliases: ['cote', 'sens', 'type'], required: true },
      { key: 'compte', label: 'Compte *', aliases: ['compte', 'code', 'numero'], required: true },
      { key: 'libelle', label: 'Libellé du poste *', aliases: ['libelle', 'intitule', 'poste', 'designation'], required: true },
      { key: 'brut', label: 'Montant Brut', aliases: ['brut', 'montant_brut', 'montant'] },
      { key: 'amort', label: 'Amort. / Provision', aliases: ['amort', 'amort_provision', 'amortissement'] },
    ],
    sampleCsv: 'cote;compte;libelle;brut;amort\nactif;244;Matériel informatique;2500000;500000\nactif;521;Banque principale;3000000;0\npassif;101;Fonds associatifs dotés;5000000;0\n',
  },
  mouvements_tresorerie: {
    label: 'Mouvements de Trésorerie (Banque / Caisse)',
    fields: [
      { key: 'date', label: 'Date', aliases: ['date', 'date_operation'] },
      { key: 'type', label: 'Type (encaissement/decaissement)', aliases: ['type', 'type_mouvement', 'sens'] },
      { key: 'categorie', label: 'Catégorie', aliases: ['categorie', 'rubrique'] },
      { key: 'libelle', label: 'Libellé *', aliases: ['libelle', 'description', 'motif'], required: true },
      { key: 'mode', label: 'Mode paiement', aliases: ['mode', 'mode_paiement'] },
      { key: 'montant', label: 'Montant *', aliases: ['montant', 'somme', 'valeur'], required: true },
    ],
    sampleCsv: 'date;type;categorie;libelle;mode;montant\n2026-02-10;encaissement;Subvention;Tranche 1 projet;virement;2500000\n2026-02-12;decaissement;Fournitures;Achat kits;especes;350000\n',
  },
  beneficiaires: {
    label: 'Bénéficiaires (Projets & Activités)',
    fields: [
      { key: 'nom', label: 'Nom complet *', aliases: ['nom', 'nom_complet', 'beneficiaire'], required: true },
      { key: 'type', label: 'Type (individu/menage/groupement)', aliases: ['type', 'type_beneficiaire'] },
      { key: 'genre', label: 'Genre (F/M)', aliases: ['genre', 'sexe'] },
      { key: 'age', label: 'Âge', aliases: ['age'] },
      { key: 'telephone', label: 'Téléphone', aliases: ['telephone', 'tel', 'phone'] },
      { key: 'localite', label: 'Localité / Commune', aliases: ['localite', 'ville', 'zone', 'village'] },
    ],
    sampleCsv: 'nom;type;genre;age;telephone;localite\nAwa Diop;individu;F;29;771234567;Thiès\nGIE Espoir;groupement;F;35;779876543;Kaolack\n',
  },
  adherents: {
    label: 'Adhérents & Membres',
    fields: [
      { key: 'nom', label: 'Nom complet *', aliases: ['nom', 'nom_complet'], required: true },
      { key: 'genre', label: 'Genre (F/M)', aliases: ['genre', 'sexe'] },
      { key: 'age', label: 'Âge', aliases: ['age'] },
      { key: 'qualite', label: 'Qualité (actif/fondateur/bienfaiteur/honoraire)', aliases: ['qualite', 'statut_membre'] },
      { key: 'telephone', label: 'Téléphone', aliases: ['telephone', 'tel'] },
      { key: 'email', label: 'Email', aliases: ['email', 'mail'] },
    ],
    sampleCsv: 'nom;genre;age;qualite;telephone;email\nMoussa Ndiaye;M;42;actif;771112233;moussa@exemple.org\n',
  },
  donateurs: {
    label: 'Registre des Donateurs',
    fields: [
      { key: 'nom', label: 'Nom du donateur *', aliases: ['nom', 'donateur', 'raison_sociale'], required: true },
      { key: 'type', label: 'Type (particulier/entreprise/fondation/diaspora/institution)', aliases: ['type', 'type_donateur'] },
      { key: 'pays', label: 'Pays', aliases: ['pays', 'country'] },
      { key: 'telephone', label: 'Téléphone', aliases: ['telephone', 'tel'] },
      { key: 'email', label: 'Email', aliases: ['email', 'mail'] },
    ],
    sampleCsv: 'nom;type;pays;telephone;email\nFondation Teranga;fondation;Sénégal;338001122;contact@teranga.org\n',
  },
  personnel: {
    label: 'Personnel (RH)',
    fields: [
      { key: 'nom', label: 'Nom complet *', aliases: ['nom', 'nom_complet'], required: true },
      { key: 'poste', label: 'Poste / Fonction', aliases: ['poste', 'fonction'] },
      { key: 'departement', label: 'Département', aliases: ['departement', 'service'] },
      { key: 'contrat', label: 'Contrat (CDI/CDD/Consultant/Volontaire/Stage)', aliases: ['contrat', 'type_contrat'] },
      { key: 'salaire', label: 'Salaire brut', aliases: ['salaire', 'salaire_brut'] },
      { key: 'telephone', label: 'Téléphone', aliases: ['telephone', 'tel'] },
    ],
    sampleCsv: 'nom;poste;departement;contrat;salaire;telephone\nFatou Sow;Comptable;Finance;CDI;450000;772223344\n',
  },
  stocks: {
    label: 'Stocks, Kits & Fournitures',
    fields: [
      { key: 'code', label: 'Code article', aliases: ['code', 'ref', 'sku'] },
      { key: 'designation', label: 'Désignation *', aliases: ['designation', 'libelle', 'article', 'nom'], required: true },
      { key: 'categorie', label: 'Catégorie', aliases: ['categorie'] },
      { key: 'unite', label: 'Unité', aliases: ['unite'] },
      { key: 'quantite', label: 'Quantité', aliases: ['quantite', 'qte', 'stock'] },
      { key: 'cout', label: 'Coût unitaire', aliases: ['cout', 'cout_unitaire', 'prix'] },
      { key: 'magasin', label: 'Magasin', aliases: ['magasin', 'depot'] },
    ],
    sampleCsv: 'code;designation;categorie;unite;quantite;cout;magasin\nKIT-01;Kit scolaire primaire;kits_beneficiaires;kit;50;12500;Magasin Central\n',
  },
}

function toNum(v: string | undefined): number {
  if (!v) return 0
  const cleaned = v.replace(/\s+/g, '').replace(/,/g, '.').replace(/[^0-9.-]/g, '')
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : 0
}

export function ImportDataView({
  db,
  onUpdate,
}: {
  db: DAssongDatabase
  onUpdate: (next: DAssongDatabase, action: string, entite: string, details: string) => void
}) {
  const [target, setTarget] = useState<ImportTarget>('ecritures_comptables')
  const [parsed, setParsed] = useState<ParsedImportData | null>(null)
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string>('')

  const config = TARGET_CONFIG[target]

  const autoMap = (headers: string[], tgt: ImportTarget) => {
    const nextMap: Record<string, string> = {}
    const lowerHeaders = headers.map((h) => ({ raw: h, norm: h.toLowerCase().replace(/[^a-z0-9]/g, '') }))
    for (const f of TARGET_CONFIG[tgt].fields) {
      const found = lowerHeaders.find((h) =>
        f.aliases.some((a) => h.norm === a.replace(/[^a-z0-9]/g, '') || h.norm.includes(a.replace(/[^a-z0-9]/g, '')))
      )
      nextMap[f.key] = found ? found.raw : ''
    }
    setMapping(nextMap)
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setErrorMsg(null)
    setStatusMsg(null)
    setFileName(file.name)
    try {
      const res = await parseImportFile(file)
      setParsed(res)
      autoMap(res.headers, target)
    } catch (err) {
      setParsed(null)
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la lecture du fichier.')
    }
  }

  const downloadSample = () => {
    const blob = new Blob([config.sampleCsv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `modele-import-${target}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const executeImport = () => {
    if (!parsed || parsed.rows.length === 0) return
    const now = Date.now()
    const today = new Date().toISOString().slice(0, 10)
    const val = (row: Record<string, string>, key: string) => {
      const col = mapping[key]
      return col ? (row[col] ?? '').trim() : ''
    }

    let nextDb = { ...db }
    let count = 0

    if (target === 'ecritures_comptables') {
      const items: EcritureComptable[] = parsed.rows
        .filter((r) => val(r, 'compte'))
        .map((r, i) => ({
          id: `ec-imp-${now}-${i}`,
          exercice: db.organisation.exercice_courant,
          date_ecriture: val(r, 'date') || today,
          journal: (['AC', 'VT', 'BQ', 'CA', 'OD', 'AN'].includes(val(r, 'journal').toUpperCase())
            ? val(r, 'journal').toUpperCase()
            : 'OD') as EcritureComptable['journal'],
          numero_piece: `IMP-${now.toString().slice(-4)}-${i + 1}`,
          compte_sycebnl: val(r, 'compte'),
          libelle_compte: val(r, 'libelle_compte') || `Compte ${val(r, 'compte')}`,
          libelle_ecriture: val(r, 'libelle') || 'Import écriture',
          debit: toNum(val(r, 'debit')),
          credit: toNum(val(r, 'credit')),
        }))
      count = items.length
      nextDb.ecritures_comptables = [...items, ...db.ecritures_comptables]
    } else if (target === 'bilan_ouverture') {
      const items: LigneBilanOuverture[] = parsed.rows
        .filter((r) => val(r, 'compte') && val(r, 'libelle'))
        .map((r, i) => {
          const brut = toNum(val(r, 'brut'))
          const amort = toNum(val(r, 'amort'))
          const cote = val(r, 'cote').toLowerCase().includes('pass') ? 'passif' : 'actif'
          return {
            id: `bo-imp-${now}-${i}`,
            cote,
            compte: val(r, 'compte'),
            libelle: val(r, 'libelle'),
            montant_brut: brut,
            amort_provision: amort,
            montant_net: Math.max(0, brut - amort),
          }
        })
      count = items.length
      nextDb.bilan_ouverture = [...items, ...(db.bilan_ouverture || [])]
    } else if (target === 'mouvements_tresorerie') {
      const compteId = db.comptes_tresorerie[0]?.id || 'cpt-1'
      const items: MouvementTresorerie[] = parsed.rows
        .filter((r) => val(r, 'libelle') && toNum(val(r, 'montant')) > 0)
        .map((r, i) => ({
          id: `mv-imp-${now}-${i}`,
          compte_id: compteId,
          projet_id: db.projets[0]?.id || '',
          date_operation: val(r, 'date') || today,
          type_mouvement: val(r, 'type').toLowerCase().includes('dec') ? 'decaissement' : 'encaissement',
          categorie: val(r, 'categorie') || 'Import',
          libelle: val(r, 'libelle'),
          reference_piece: `IMP-${i + 1}`,
          mode_paiement: (['virement', 'cheque', 'especes', 'wave', 'orange_money'].includes(val(r, 'mode'))
            ? val(r, 'mode')
            : 'virement') as MouvementTresorerie['mode_paiement'],
          montant: toNum(val(r, 'montant')),
        }))
      const delta = items.reduce((s, m) => s + (m.type_mouvement === 'encaissement' ? m.montant : -m.montant), 0)
      count = items.length
      nextDb.mouvements_tresorerie = [...items, ...db.mouvements_tresorerie]
      nextDb.comptes_tresorerie = db.comptes_tresorerie.map((c) =>
        c.id === compteId ? { ...c, solde_actuel: c.solde_actuel + delta } : c
      )
    } else if (target === 'beneficiaires') {
      const items: Beneficiaire[] = parsed.rows
        .filter((r) => val(r, 'nom'))
        .map((r, i) => ({
          id: `ben-imp-${now}-${i}`,
          projet_id: db.projets[0]?.id || '',
          code: `BEN-${String(db.beneficiaires.length + i + 1).padStart(3, '0')}`,
          nom_complet: val(r, 'nom'),
          type_beneficiaire: (['individu', 'menage', 'groupement'].includes(val(r, 'type').toLowerCase())
            ? val(r, 'type').toLowerCase()
            : 'individu') as Beneficiaire['type_beneficiaire'],
          genre: val(r, 'genre').toUpperCase().startsWith('M') ? 'M' : 'F',
          age: val(r, 'age') ? toNum(val(r, 'age')) : undefined,
          telephone: val(r, 'telephone'),
          localite: val(r, 'localite'),
          vulnerabilite: '',
          date_inscription: today,
          statut: 'actif',
        }))
      count = items.length
      nextDb.beneficiaires = [...items, ...db.beneficiaires]
    } else if (target === 'adherents') {
      const items: Adherent[] = parsed.rows
        .filter((r) => val(r, 'nom'))
        .map((r, i) => ({
          id: `adh-imp-${now}-${i}`,
          numero_membre: `ADH-${String(db.adherents.length + i + 1).padStart(3, '0')}`,
          nom_complet: val(r, 'nom'),
          genre: val(r, 'genre').toUpperCase().startsWith('M') ? 'M' : 'F',
          age: val(r, 'age') ? toNum(val(r, 'age')) : undefined,
          telephone: val(r, 'telephone'),
          email: val(r, 'email'),
          qualite: (['actif', 'fondateur', 'bienfaiteur', 'honoraire'].includes(val(r, 'qualite').toLowerCase())
            ? val(r, 'qualite').toLowerCase()
            : 'actif') as Adherent['qualite'],
          date_adhesion: today,
          statut: 'actif',
        }))
      count = items.length
      nextDb.adherents = [...items, ...db.adherents]
    } else if (target === 'donateurs') {
      const items: Donateur[] = parsed.rows
        .filter((r) => val(r, 'nom'))
        .map((r, i) => ({
          id: `dnt-imp-${now}-${i}`,
          code: `DON-${String(db.donateurs.length + i + 1).padStart(3, '0')}`,
          nom: val(r, 'nom'),
          type_donateur: (['particulier', 'entreprise', 'fondation', 'diaspora', 'institution'].includes(val(r, 'type').toLowerCase())
            ? val(r, 'type').toLowerCase()
            : 'particulier') as Donateur['type_donateur'],
          pays: val(r, 'pays') || db.organisation.pays,
          telephone: val(r, 'telephone'),
          email: val(r, 'email'),
          adresse: '',
          notes: `Importé (${fileName})`,
        }))
      count = items.length
      nextDb.donateurs = [...items, ...db.donateurs]
    } else if (target === 'personnel') {
      const items: PersonnelMembre[] = parsed.rows
        .filter((r) => val(r, 'nom'))
        .map((r, i) => ({
          id: `pers-imp-${now}-${i}`,
          matricule: `ONG-${String(db.personnel.length + i + 1).padStart(3, '0')}`,
          nom_complet: val(r, 'nom'),
          poste: val(r, 'poste') || 'Chargé de mission',
          departement: val(r, 'departement') || 'Programmes',
          type_contrat: (['CDI', 'CDD', 'Consultant', 'Volontaire', 'Stage'].includes(val(r, 'contrat'))
            ? val(r, 'contrat')
            : 'CDD') as PersonnelMembre['type_contrat'],
          date_embauche: today,
          salaire_brut: toNum(val(r, 'salaire')),
          telephone: val(r, 'telephone'),
          statut: 'actif',
        }))
      count = items.length
      nextDb.personnel = [...items, ...db.personnel]
    } else if (target === 'stocks') {
      const items: ArticleStock[] = parsed.rows
        .filter((r) => val(r, 'designation'))
        .map((r, i) => ({
          id: `stk-imp-${now}-${i}`,
          code: val(r, 'code') || `ART-${db.stocks.length + i + 1}`,
          designation: val(r, 'designation'),
          categorie: (['fournitures', 'kits_beneficiaires', 'intrants', 'medicaments', 'equipement'].includes(val(r, 'categorie'))
            ? val(r, 'categorie')
            : 'kits_beneficiaires') as ArticleStock['categorie'],
          unite: val(r, 'unite') || 'unité',
          quantite_stock: toNum(val(r, 'quantite')),
          seuil_alerte: 5,
          cout_unitaire: toNum(val(r, 'cout')),
          magasin: val(r, 'magasin') || 'Magasin Central',
        }))
      count = items.length
      nextDb.stocks = [...items, ...db.stocks]
    }

    onUpdate(nextDb, 'IMPORTATION', target, `${count} ligne(s) importée(s) depuis ${fileName}`)
    setStatusMsg(`${count} enregistrement(s) importé(s) avec succès dans « ${config.label} ».`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Importation de Données Multi-Formats</h1>
          <p className="text-sm text-foreground-muted">
            Importez vos données depuis <strong>Excel (.xlsx / .xls), CSV, Texte (.txt / .tsv), PDF ou JSON</strong> directement en local.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadSample}
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-accent-clair/30"
        >
          <Download className="h-4 w-4" /> Télécharger modèle CSV
        </button>
      </div>

      <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-foreground-muted">1. Module de destination</label>
            <select
              value={target}
              onChange={(e) => {
                const t = e.target.value as ImportTarget
                setTarget(t)
                if (parsed) autoMap(parsed.headers, t)
              }}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm font-medium"
            >
              {Object.entries(TARGET_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-foreground-muted">2. Fichier à importer</label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary/40 bg-accent-clair/20 px-4 py-2.5 text-sm font-medium text-primary hover:bg-accent-clair/40">
              <Upload className="h-4 w-4" />
              <span>{fileName || 'Choisir un fichier (.xlsx, .xls, .csv, .txt, .pdf, .json)'}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.txt,.tsv,.pdf,.json"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-lg bg-danger/15 px-3 py-2 text-xs font-medium text-danger">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-lg bg-success/15 px-3 py-2 text-xs font-medium text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {statusMsg}
          </div>
        )}

        {parsed && parsed.warnings.length > 0 && (
          <div className="rounded-lg bg-warning/15 px-3 py-2 text-xs text-secondary space-y-1">
            {parsed.warnings.map((w, i) => <div key={i}>• {w}</div>)}
          </div>
        )}
      </div>

      {parsed && parsed.rows.length > 0 && (
        <div className="rounded-xl border border-surface-border bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              Mappage des colonnes ({parsed.rows.length} ligne(s) détectée(s) · format {parsed.format.toUpperCase()})
            </h2>
            <button
              type="button"
              onClick={executeImport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <CheckCircle2 className="h-4 w-4" /> Confirmer l’importation ({parsed.rows.length} lignes)
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {config.fields.map((f) => (
              <div key={f.key} className="space-y-1">
                <label className="text-xs font-medium text-foreground-muted">{f.label}</label>
                <select
                  value={mapping[f.key] || ''}
                  onChange={(e) => setMapping((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  className="w-full rounded-lg border border-surface-border px-2.5 py-1.5 text-xs"
                >
                  <option value="">— Ignorer —</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-lg border border-surface-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-border bg-sidebar uppercase text-foreground-muted">
                <tr>
                  {parsed.headers.map((h) => <th key={h} className="px-3 py-2">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {parsed.rows.slice(0, 10).map((row, idx) => (
                  <tr key={idx}>
                    {parsed.headers.map((h) => <td key={h} className="px-3 py-2">{row[h] || '—'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

