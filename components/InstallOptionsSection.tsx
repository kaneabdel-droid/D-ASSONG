import Link from 'next/link'
import { Apple, CheckCircle2, Download, Globe, Laptop, Monitor, Terminal } from 'lucide-react'

const PLATEFORMES = [
  {
    icon: Monitor,
    os: 'Windows (10, 11 & Server)',
    badge: 'Installateur natif .EXE',
    paquet: 'D-ASSONG-Setup.exe',
    downloadHref: '/downloads/D-ASSONG-Setup.exe',
    downloadLabel: 'Télécharger D-ASSONG-Setup.exe',
    secondaryHref: '/downloads/D-ASSONG-MultiOS-Installer.zip',
    secondaryLabel: 'Pack ZIP (install.bat)',
    commande: 'Double-clic sur D-ASSONG-Setup.exe → choisir dossier & raccourci',
    details: [
      'Assistant guidé : choix du dossier d’installation et du raccourci (Bureau / Menu Démarrer)',
      'Aucune base de données externe requise (100 % autonome hors-ligne)',
      'Lancement automatique sur http://localhost:3011/app',
    ],
  },
  {
    icon: Apple,
    os: 'macOS (Apple Silicon & Intel)',
    badge: 'Pack Multi-OS',
    paquet: 'D-ASSONG-MultiOS-Installer.zip',
    downloadHref: '/downloads/D-ASSONG-MultiOS-Installer.zip',
    downloadLabel: 'Télécharger pour macOS (.zip)',
    commande: 'Dézipper puis Terminal : chmod +x install.sh && ./install.sh',
    details: [
      'Compatible macOS Ventura, Sonoma, Sequoia (M1/M2/M3/M4 & Intel)',
      'Création d’un lanceur .command dans votre dossier Applications ou Bureau',
      'Fonctionnement local isolé sans connexion internet',
    ],
  },
  {
    icon: Terminal,
    os: 'Linux (Ubuntu, Debian, Fedora, Mint)',
    badge: 'Pack Multi-OS',
    paquet: 'D-ASSONG-MultiOS-Installer.zip',
    downloadHref: '/downloads/D-ASSONG-MultiOS-Installer.zip',
    downloadLabel: 'Télécharger pour Linux (.zip)',
    commande: 'Dézipper puis Terminal : chmod +x install.sh && ./install.sh',
    details: [
      'Déploiement rapide sur poste bureautique ou serveur local d’ONG',
      'Génération automatique du raccourci lanceur (.desktop) et script de démarrage',
      'Compatible architectures x64 et ARM64',
    ],
  },
  {
    icon: Globe,
    os: 'Web, PWA & Réseau Local (LAN)',
    badge: 'Toutes plateformes',
    paquet: 'Navigateur / Intranet / Tablette',
    appHref: '/app',
    downloadLabel: 'Ouvrir l’application Web / PWA',
    commande: 'd-assong.dembasolution.com/app (ou http://<IP-SERVEUR>:3011/app)',
    details: [
      'Utilisable sur Windows, macOS, Linux, Android, iOS & Chromebooks',
      'Partage possible sur réseau local d’association (http://<IP>:3011/app)',
      'Sauvegarde chiffrée AES-256-GCM (.dassong-backup) portable entre tous vos appareils',
    ],
  },
]

export function InstallOptionsSection({ compact = false }: { compact?: boolean }) {
  return (
    <section id="installation" className="rounded-2xl border border-primary/20 bg-surface p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-clair px-3 py-1 text-xs font-bold text-primary">
            <Laptop className="h-3.5 w-3.5" /> Installateurs Multi-Systèmes & Multi-Plateformes
          </div>
          <h2 className="text-2xl font-bold">
            Téléchargez et installez D-ASSONG sur votre système
          </h2>
          <p className="text-sm text-foreground-muted">
            Téléchargez l’installateur adapté à votre appareil : installation locale guidée (dossier & raccourci uniquement) ou accès direct navigateur / réseau local.
          </p>
        </div>
        {!compact && (
          <Link
            href="/guide"
            className="rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-accent-clair/30"
          >
            Consulter le guide d’installation
          </Link>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {PLATEFORMES.map((p) => {
          const Icon = p.icon
          return (
            <div key={p.os} className="rounded-xl border border-surface-border bg-background p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-accent-clair p-2 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base">{p.os}</h3>
                      <div className="text-xs font-mono text-foreground-muted">{p.paquet}</div>
                    </div>
                  </div>
                  <span className="rounded-full bg-accent-clair px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    {p.badge}
                  </span>
                </div>

                <div className="rounded-lg border border-surface-border bg-surface px-3 py-2 font-mono text-xs text-primary">
                  {p.commande}
                </div>

                <ul className="space-y-1.5 text-xs text-foreground-muted">
                  {p.details.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {p.downloadHref ? (
                  <a
                    href={p.downloadHref}
                    download
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    <Download className="h-4 w-4" /> {p.downloadLabel}
                  </a>
                ) : (
                  <Link
                    href={p.appHref || '/app'}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    <Globe className="h-4 w-4" /> {p.downloadLabel}
                  </Link>
                )}
                {p.secondaryHref && (
                  <a
                    href={p.secondaryHref}
                    download
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-surface-border bg-surface px-3 py-2.5 text-xs font-semibold hover:bg-sidebar"
                  >
                    <Download className="h-3.5 w-3.5" /> {p.secondaryLabel}
                  </a>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-surface-border bg-sidebar p-4">
        <p className="text-xs sm:text-sm text-foreground-muted">
          Besoin d’une clé de licence officielle (<code className="font-mono">DASG-...</code>) après l’essai gratuit de 7 jours ?
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/demo"
            className="rounded-lg border border-primary bg-surface px-4 py-2 text-xs font-semibold text-primary hover:bg-accent-clair/30"
          >
            Tester la démo gratuite
          </Link>
          <Link
            href="/checkout-local"
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Commander une licence
          </Link>
        </div>
      </div>
    </section>
  )
}
