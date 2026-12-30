'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  LayoutDashboard,
  FolderKanban,
  HandCoins,
  PiggyBank,
  FileCheck2,
  Wallet,
  BookOpen,
  FileSpreadsheet,
  Building2,
  HeartHandshake,
  CalendarCheck,
  Users,
  Handshake,
  BarChart3,
  Settings,
  KeyRound,
  ShieldAlert,
  Menu,
  X,
  UserCog,
  Package,
  Scale,
  ClipboardList,
  Target,
  TrendingUp,
  BookMarked,
  UserCheck,
  Upload,
} from 'lucide-react'
import type { DAssongDatabase } from '@/lib/types'
import {
  getOrCreateDeviceId,
  getStoredLicenseKey,
  loadDatabase,
  saveDatabase,
  setStoredLicenseKey,
  touchLastSeen,
  withAudit,
} from '@/lib/local-db'
import {
  createTrialLicensePayload,
  evaluateLicensePayload,
  verifyLicenseKey,
  type LicenseEvaluation,
  type LicensePayload,
} from '@/lib/license-crypto'
import { DashboardView } from './views/DashboardView'
import { ProjectsAndGrantsView } from './views/ProjectsAndGrantsView'
import { BudgetsAndRequestsView } from './views/BudgetsAndRequestsView'
import { FinanceSycebnlView } from './views/FinanceSycebnlView'
import { OperationsAndImpactView } from './views/OperationsAndImpactView'
import { SettingsAndLicenseView } from './views/SettingsAndLicenseView'
import { PersonnelAndStocksView } from './views/PersonnelAndStocksView'
import { ProcurementAndDebtsView } from './views/ProcurementAndDebtsView'
import { MonitoringAndStatsView } from './views/MonitoringAndStatsView'
import { AdherentsCotisationsView } from './views/AdherentsCotisationsView'
import { ImportDataView } from './views/ImportDataView'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'projets', label: 'Programmes & Projets', icon: FolderKanban },
  { id: 'subventions', label: 'Subventions', icon: HandCoins },
  { id: 'budgets', label: 'Budgets & Lignes', icon: PiggyBank },
  { id: 'demandes', label: 'Demandes de fonds', icon: FileCheck2 },
  { id: 'tresorerie', label: 'Trésorerie', icon: Wallet },
  { id: 'comptabilite', label: 'Comptabilité', icon: BookOpen },
  { id: 'sycebnl', label: 'États Financiers', icon: FileSpreadsheet },
  { id: 'creances_dettes', label: 'Créances & Dettes', icon: Scale },
  { id: 'investissements', label: 'Investissements', icon: Building2 },
  { id: 'dons', label: 'Dotations & Dons', icon: HeartHandshake },
  { id: 'donateurs', label: 'Registre Donateurs', icon: BookMarked },
  { id: 'adherents', label: 'Adhérents & Cotisations', icon: UserCheck },
  { id: 'stocks', label: 'Stocks & Kits', icon: Package },
  { id: 'marches', label: 'Commandes & Marchés', icon: ClipboardList },
  { id: 'personnel', label: 'Personnel (RH)', icon: UserCog },
  { id: 'activites', label: 'Activités & Coaching', icon: CalendarCheck },
  { id: 'beneficiaires', label: 'Bénéficiaires', icon: Users },
  { id: 'partenaires', label: 'Partenaires & Bailleurs', icon: Handshake },
  { id: 'suivi_eval', label: 'Suivi-Évaluation (S&E)', icon: Target },
  { id: 'ratios_stats', label: 'Ratios & Statistiques', icon: TrendingUp },
  { id: 'rapports', label: 'Rapports PDF', icon: BarChart3 },
  { id: 'import', label: 'Importation Données', icon: Upload },
  { id: 'parametres', label: 'Paramètres & Licence', icon: Settings },
]

const TRIAL_KEY_STORAGE = 'dassong_trial_payload'

export function DAssongApp({ initialDemo = false }: { initialDemo?: boolean }) {
  const [db, setDb] = useState<DAssongDatabase | null>(null)
  const [tab, setTab] = useState('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [deviceId, setDeviceId] = useState('DEV-LOCAL')
  const [isDemo, setIsDemo] = useState(initialDemo)
  const [licenseEval, setLicenseEval] = useState<LicenseEvaluation>({ state: 'missing', message: 'Vérification...' })
  const [gateKey, setGateKey] = useState('')
  const [gateError, setGateError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
      ; (async () => {
        const params = new URLSearchParams(window.location.search)
        const demoParam = initialDemo || params.get('demo') === '1'
        const devId = getOrCreateDeviceId()
        const lastSeen = touchLastSeen()
        const loadedDb = await loadDatabase()
        let payload: LicensePayload | null = null

        const rawKey = getStoredLicenseKey()
        if (rawKey) {
          const res = await verifyLicenseKey(rawKey)
          if (res.valid && res.payload) payload = res.payload
        } else {
          try {
            const rawTrial = window.localStorage.getItem(TRIAL_KEY_STORAGE)
            if (rawTrial) payload = JSON.parse(rawTrial) as LicensePayload
          } catch { }
        }

        if (!mounted) return
        setDeviceId(devId)
        setDb(loadedDb)
        setIsDemo(demoParam && !rawKey)
        setLicenseEval(evaluateLicensePayload(payload, devId, lastSeen))
      })()
    return () => {
      mounted = false
    }
  }, [initialDemo])

  const handleUpdate = async (next: DAssongDatabase, action: string, entite: string, details: string) => {
    const audited = withAudit(next, next.utilisateurs[0]?.nom_complet || 'Utilisateur', next.utilisateurs[0]?.role || 'admin', action, entite, details)
    setDb(audited)
    await saveDatabase(audited)
  }

  const handleReplaceDb = async (next: DAssongDatabase) => {
    setDb(next)
    await saveDatabase(next)
  }

  const handleActivateLicense = async (rawKey: string): Promise<{ ok: boolean; error?: string }> => {
    const check = await verifyLicenseKey(rawKey)
    if (!check.valid || !check.payload) {
      return { ok: false, error: check.error || 'Clé invalide.' }
    }
    const ev = evaluateLicensePayload(check.payload, deviceId, null)
    if (ev.state === 'device_mismatch' || ev.state === 'suspended' || ev.state === 'annual_expired') {
      return { ok: false, error: ev.message }
    }
    setStoredLicenseKey(rawKey)
    setLicenseEval(ev)
    return { ok: true }
  }

  const startTrial = () => {
    const trial = createTrialLicensePayload(db?.organisation.nom || 'Mon Association', deviceId)
    window.localStorage.setItem(TRIAL_KEY_STORAGE, JSON.stringify(trial))
    setLicenseEval(evaluateLicensePayload(trial, deviceId, null))
  }

  if (!db) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-foreground-muted">
        Chargement du coffre local D-ASSONG...
      </div>
    )
  }

  const isLocked =
    !isDemo &&
    ['missing', 'invalid', 'device_mismatch', 'clock_tampered', 'suspended', 'trial_expired', 'annual_expired'].includes(
      licenseEval.state
    )

  if (isLocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-lg rounded-2xl border border-surface-border bg-surface p-6 shadow-lg space-y-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-accent-clair p-3 text-primary">
              <KeyRound className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Activation D-ASSONG (Local)</h1>
              <p className="text-xs text-foreground-muted">Suite DembaSolution · Gestion Associations & ONG</p>
            </div>
          </div>

          <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-foreground flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-secondary" />
            <div>
              {'message' in licenseEval ? licenseEval.message : 'Licence requise.'}
              <div className="mt-1 font-mono text-xs text-foreground-muted">Identifiant de ce poste : {deviceId}</div>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault()
              setGateError(null)
              const res = await handleActivateLicense(gateKey)
              if (!res.ok) setGateError(res.error || 'Clé refusée.')
            }}
            className="space-y-3"
          >
            <label className="block text-sm font-medium">Clé de licence officielle (`DASG-...`)</label>
            <textarea
              rows={3}
              value={gateKey}
              onChange={(e) => setGateKey(e.target.value)}
              placeholder="Collez votre clé DASG-... ici"
              className="w-full rounded-lg border border-surface-border px-3 py-2 font-mono text-xs"
            />
            {gateError && <p className="text-xs font-medium text-danger">{gateError}</p>}
            <button className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
              Activer ma licence D-ASSONG
            </button>
          </form>

          {licenseEval.state === 'missing' && (
            <button
              onClick={startTrial}
              className="w-full rounded-lg border border-primary/40 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-accent-clair/40"
            >
              Démarrer l’essai gratuit de 7 jours (Complet)
            </button>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3 text-xs text-foreground-muted">
            <span>Annuelle : 100 000 FCFA · Illimitée : 500 000 FCFA</span>
            <Link href="/tarifs" className="font-semibold text-primary hover:underline">
              Acquérir une licence →
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar Desktop */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-surface-border bg-sidebar transition-transform lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-surface-border px-4">
          <div>
            <span className="text-lg font-extrabold tracking-tight text-primary">D-ASSONG</span>
            <span className="block text-[11px] text-foreground-muted">Suite DembaSolution · Local</span>
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3 overflow-y-auto max-h-[calc(100vh-8rem)]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id)
                  setMobileOpen(false)
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${active ? 'bg-primary text-primary-foreground' : 'text-foreground-muted hover:bg-surface hover:text-foreground'
                  }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="border-t border-surface-border p-3 text-[11px] text-foreground-muted">
          {licenseEval.state === 'trial_active' && (
            <div className="rounded bg-warning/15 px-2 py-1 text-secondary font-medium">
              Essai gratuit : {licenseEval.daysLeft}j restants
            </div>
          )}
          {licenseEval.state === 'active_annual' && (
            <div className="rounded bg-accent-clair px-2 py-1 text-primary font-medium">
              Licence Annuelle ({licenseEval.daysLeft}j)
            </div>
          )}
          {licenseEval.state === 'active_unlimited' && (
            <div className="rounded bg-success/15 px-2 py-1 text-success font-medium">
              Licence Illimitée Active
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex h-14 items-center justify-between border-b border-surface-border bg-surface px-4 lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="inline-flex items-center gap-2 text-sm font-semibold">
            <Menu className="h-5 w-5" /> D-ASSONG
          </button>
          <span className="text-xs font-mono text-primary">{db.organisation.sigle}</span>
        </header>

        {isDemo && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/20 bg-accent-clair/60 px-4 py-2 text-xs">
            <span>
              <strong>Démo Gratuite Interactive D-ASSONG</strong> — Explorez tous les modules librement (données de démonstration locales).
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setIsDemo(false)
                  setTab('parametres')
                }}
                className="rounded-md bg-primary px-3 py-1 font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Activer une licence / Essai 7j
              </button>
              <Link href="/tarifs" className="font-semibold text-primary hover:underline">
                Tarifs →
              </Link>
            </div>
          </div>
        )}

        <main className="flex-1 min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {tab === 'dashboard' && <DashboardView db={db} onNavigate={setTab} />}
          {(tab === 'projets' || tab === 'subventions' || tab === 'partenaires') && (
            <ProjectsAndGrantsView mode={tab} db={db} onUpdate={handleUpdate} />
          )}
          {(tab === 'budgets' || tab === 'demandes') && (
            <BudgetsAndRequestsView mode={tab} db={db} onUpdate={handleUpdate} />
          )}
          {(tab === 'tresorerie' || tab === 'comptabilite' || tab === 'sycebnl' || tab === 'investissements' || tab === 'dons' || tab === 'donateurs') && (
            <FinanceSycebnlView mode={tab} db={db} onUpdate={handleUpdate} />
          )}
          {(tab === 'activites' || tab === 'beneficiaires' || tab === 'rapports') && (
            <OperationsAndImpactView mode={tab} db={db} onUpdate={handleUpdate} />
          )}
          {(tab === 'personnel' || tab === 'stocks') && (
            <PersonnelAndStocksView mode={tab} db={db} onUpdate={handleUpdate} />
          )}
          {(tab === 'creances_dettes' || tab === 'marches') && (
            <ProcurementAndDebtsView mode={tab} db={db} onUpdate={handleUpdate} />
          )}
          {(tab === 'suivi_eval' || tab === 'ratios_stats') && (
            <MonitoringAndStatsView mode={tab} db={db} onUpdate={handleUpdate} />
          )}
          {tab === 'adherents' && (
            <AdherentsCotisationsView db={db} onUpdate={handleUpdate} />
          )}
          {tab === 'import' && (
            <ImportDataView db={db} onUpdate={handleUpdate} />
          )}
          {tab === 'parametres' && (
            <SettingsAndLicenseView
              db={db}
              deviceId={deviceId}
              licenseEval={licenseEval}
              onActivateLicense={handleActivateLicense}
              onUpdate={handleUpdate}
              onReplaceDb={handleReplaceDb}
            />
          )}
        </main>
      </div>
    </div>
  )
}

