import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  FolderKanban,
  HandCoins,
  Laptop,
  PlayCircle,
  ShieldCheck,
  Users,
  WifiOff,
} from 'lucide-react'

import { InstallOptionsSection } from '@/components/InstallOptionsSection'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-surface-border bg-surface sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-primary">D-ASSONG</span>
            <span className="rounded-full bg-accent-clair px-2.5 py-0.5 text-xs font-semibold text-primary">
              Suite DembaSolution
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
            <Link href="/demo" className="font-semibold text-primary hover:underline">
              Démo gratuite
            </Link>
            <Link href="/guide" className="text-foreground-muted hover:text-foreground">
              Guide utilisateur
            </Link>
            <Link href="/tarifs" className="text-foreground-muted hover:text-foreground">
              Tarifs
            </Link>
            <Link href="/checkout-local" className="text-foreground-muted hover:text-foreground">
              Acquérir une licence
            </Link>
            <Link href="/app" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:bg-primary-hover">
              Ouvrir l’application
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 space-y-16">
        {/* Hero */}
        <section className="text-center space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent-clair px-3.5 py-1 text-xs font-semibold text-primary">
            <WifiOff className="h-3.5 w-3.5" /> Application Locale Multi-OS (Windows · macOS · Linux) · 100 % Hors-Ligne
          </span>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Gestion complète des Associations, ONG & Fondations
          </h1>
          <p className="mx-auto max-w-2xl text-base text-foreground-muted">
            Installez <strong>D-ASSONG</strong> directement sur votre poste sans dépendre d’internet : subventions, budgets, projets & programmes, demandes de fonds, trésorerie, états financiers{' '}
            <strong>SYCEBNL (Système Normal & SMT)</strong>, Maroc, Mauritanie, Nigéria et Ghana, dons, activités et bénéficiaires.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover shadow-sm"
            >
              <PlayCircle className="h-4 w-4" /> Essayer la Démo Gratuite
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-lg border border-primary bg-surface px-6 py-3 text-sm font-semibold text-primary hover:bg-accent-clair/30"
            >
              Démarrer l’essai local (7 jours) <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/tarifs"
              className="rounded-lg border border-surface-border bg-surface px-6 py-3 text-sm font-semibold hover:bg-sidebar"
            >
              Tarifs (100 000 / 500 000 FCFA)
            </Link>
          </div>
        </section>

        {/* Priorité Application Locale */}
        <section className="rounded-2xl border border-primary/25 bg-surface p-8 grid gap-8 md:grid-cols-2 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-lg bg-accent-clair px-3 py-1 text-xs font-bold text-primary">
              <Laptop className="h-4 w-4" /> Souveraineté & Rapidité en Version Locale
            </div>
            <h2 className="text-2xl font-bold">Vos données restent chez vous, même sans connexion</h2>
            <p className="text-sm text-foreground-muted">
              Conçue pour les réalités du terrain, la version locale de D-ASSONG fonctionne en totale autonomie sur votre ordinateur ou serveur local avec un installeur simplifié.
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success shrink-0" /> Fonctionnement 100 % hors-ligne ultra-rapide (IndexedDB)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success shrink-0" /> Sauvegardes chiffrées AES-256-GCM (.dassong-backup)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success shrink-0" /> Clés de licence cryptographiques ECDSA P-256 (DASG-...)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success shrink-0" /> Journal d’audit immuable & gestion d’équipe RBAC</li>
            </ul>
          </div>
          <div className="rounded-xl border border-surface-border bg-sidebar p-6 space-y-4">
            <h3 className="font-bold text-lg text-primary">Testez D-ASSONG sans inscription</h3>
            <p className="text-sm text-foreground-muted">
              Accédez immédiatement à notre environnement de démonstration pré-rempli (projets, subventions, demandes de fonds, trésorerie, liasse SYCEBNL).
            </p>
            <Link
              href="/demo"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <PlayCircle className="h-4 w-4" /> Lancer la Démo Gratuite Interactive
            </Link>
            <p className="text-xs text-center text-foreground-muted">
              Portail officiel : <strong>d-assong.dembasolution.com</strong>
            </p>
          </div>
        </section>

        {/* Modules */}
        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: HandCoins, title: 'Subventions, Budgets & Marchés', desc: 'Conventions bailleurs, suivi budgétaire, demandes de fonds, appels d’offres, commandes, créances & dettes.' },
            { icon: FileSpreadsheet, title: 'États Financiers & Ratios', desc: 'SYCEBNL (Normal & SMT), Maroc CGNC, Mauritanie PCM, Nigéria & Ghana IPSAS, ratios financiers & export liasse PDF 5 pages.' },
            { icon: FolderKanban, title: 'Projets, Activités & S&E', desc: 'Programmes, formations, coachings, indicateurs de Suivi-Évaluation (S&E), stocks & personnel RH.' },
            { icon: Users, title: 'Donateurs & Bénéficiaires', desc: 'Registre Donateurs avec cumul, dotations, dons, reçus fiscaux, bénéficiaires & statistiques détaillées.' },
          ].map((f) => {
            const Icon = f.icon
            return (
              <div key={f.title} className="rounded-xl border border-surface-border bg-surface p-5 space-y-2">
                <Icon className="h-6 w-6 text-primary" />
                <h2 className="font-bold">{f.title}</h2>
                <p className="text-sm text-foreground-muted">{f.desc}</p>
              </div>
            )
          })}
        </section>

        {/* Options d'installation tous systèmes & plateformes */}
        <InstallOptionsSection />

        {/* Tarifs */}
        <section className="rounded-2xl border border-primary/20 bg-surface p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-primary font-bold">
              <ShieldCheck className="h-5 w-5" /> Deux formules claires pour votre structure
            </div>
            <ul className="space-y-1 text-sm text-foreground-muted">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> <strong>Licence Annuelle : 100 000 FCFA / an</strong></li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> <strong>Licence Illimitée (À vie) : 500 000 FCFA</strong></li>
            </ul>
            <p className="text-xs text-foreground-muted">
              Support DembaSolution : +221 70 848 42 98 · support@dembasolution.com
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/demo" className="rounded-lg border border-primary px-5 py-3 text-sm font-semibold text-primary hover:bg-accent-clair/30">
              Démo gratuite
            </Link>
            <Link href="/checkout-local" className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
              Commander une clé de licence
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
