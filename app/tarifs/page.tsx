import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { DASSONG_PLANS, formatFcfa } from '@/lib/tarifs'
import { InstallOptionsSection } from '@/components/InstallOptionsSection'

export default function TarifsPage() {
  const plans = [DASSONG_PLANS.annuelle, DASSONG_PLANS.illimitee]

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-surface-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-extrabold text-primary">D-ASSONG</Link>
          <Link href="/app" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Ouvrir D-ASSONG</Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-14 space-y-10">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold sm:text-4xl">Tarifs Officiels D-ASSONG (Installation Locale)</h1>
          <p className="text-foreground-muted">Essai gratuit de 7 jours inclus sur votre poste. Attribution par clé cryptographique `DASG-...`.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {plans.map((p) => (
            <div key={p.id} className={`rounded-2xl border bg-surface p-6 flex flex-col justify-between ${p.id === 'illimitee' ? 'border-primary ring-2 ring-primary/20' : 'border-surface-border'}`}>
              <div className="space-y-4">
                {p.badge && (
                  <span className="inline-block rounded-full bg-accent-clair px-3 py-1 text-xs font-semibold text-primary">
                    {p.badge}
                  </span>
                )}
                <h2 className="text-2xl font-bold">{p.nom}</h2>
                <div className="text-3xl font-extrabold text-primary">{formatFcfa(p.prixFcfa)}</div>
                <p className="text-sm text-foreground-muted">{p.description}</p>
                <ul className="space-y-2 pt-2 text-sm">
                  {p.avantages.map((a) => (
                    <li key={a} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={`/checkout-local?plan=${p.id}`}
                className="mt-6 block w-full rounded-lg bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Acquérir la {p.nom}
              </Link>
            </div>
          ))}
        </div>

        <InstallOptionsSection compact />
      </main>
    </div>
  )
}

