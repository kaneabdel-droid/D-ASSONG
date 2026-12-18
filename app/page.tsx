import Link from 'next/link'
import { ArrowRight, CheckCircle2, FileSpreadsheet, FolderKanban, HandCoins, ShieldCheck } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-surface-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <span className="text-xl font-extrabold text-primary">D-ASSONG</span>
            <span className="ml-2 rounded-full bg-accent-clair px-2.5 py-0.5 text-xs font-semibold text-primary">Suite DembaSolution</span>
          </div>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/tarifs" className="text-foreground-muted hover:text-foreground">Tarifs</Link>
            <Link href="/checkout-local" className="text-foreground-muted hover:text-foreground">Acquérir une licence</Link>
            <Link href="/admin/login" className="text-foreground-muted hover:text-foreground">Admin</Link>
            <Link href="/app" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:bg-primary-hover">
              Ouvrir l’application
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 space-y-16">
        <section className="text-center space-y-6">
          <span className="inline-block rounded-full bg-accent-clair px-3 py-1 text-xs font-semibold text-primary">
            100% Installation Locale · Sans Cloud Obligatoire · Conforme OHADA SYCEBNL
          </span>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Gestion complète des Associations, ONG & Fondations
          </h1>
          <p className="mx-auto max-w-2xl text-base text-foreground-muted">
            Subventions, budgets, projets & programmes, demandes de fonds, trésorerie, comptabilité et états financiers{' '}
            <strong>SYCEBNL (Système Normal & SMT)</strong>, investissements, dotations, dons, formations, coaching et bénéficiaires.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/app" className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
              Lancer D-ASSONG (Essai 7 jours) <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/tarifs" className="rounded-lg border border-surface-border bg-surface px-6 py-3 text-sm font-semibold hover:bg-sidebar">
              Voir les licences (100 000 / 500 000 FCFA)
            </Link>
          </div>
        </section>

        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: HandCoins, title: 'Subventions & Budgets', desc: 'Conventions bailleurs, suivi budgétaire par ligne, engagements et demandes de fonds multi-niveaux.' },
            { icon: FileSpreadsheet, title: 'SYCEBNL Normal & SMT', desc: 'Bilan, Compte de Résultat EBNL, TFT, Recettes/Dépenses SMT et export liasse PDF en 1 clic.' },
            { icon: FolderKanban, title: 'Projets & Activités', desc: 'Programmes, formations, accompagnements, coaching, bénéficiaires et rapports d’impact.' },
            { icon: ShieldCheck, title: 'Sécurité & Autonomie', desc: 'Base locale IndexedDB, sauvegarde chiffrée AES-256-GCM, journal d’audit et licence ECDSA P-256.' },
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

        <section className="rounded-2xl border border-primary/20 bg-surface p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">Deux formules claires pour votre structure</h2>
            <ul className="space-y-1 text-sm text-foreground-muted">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> <strong>Licence Annuelle : 100 000 FCFA / an</strong></li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> <strong>Licence Illimitée (À vie) : 500 000 FCFA</strong></li>
            </ul>
          </div>
          <Link href="/checkout-local" className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
            Commander une clé de licence
          </Link>
        </section>
      </main>
    </div>
  )
}

