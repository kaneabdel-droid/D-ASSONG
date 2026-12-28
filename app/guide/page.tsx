import Link from 'next/link'
import { ArrowLeft, BookOpen, CheckCircle2, PlayCircle } from 'lucide-react'

export const metadata = {
  title: 'Guide Utilisateur — D-ASSONG',
  description: 'Manuel complet d’installation locale, de prise en main et d’exploitation de D-ASSONG (Associations & ONG).',
}

const SECTIONS = [
  {
    titre: '1. Installation Locale & Activation de Licence',
    etapes: [
      'Exécutez le fichier D-ASSONG-Setup.exe (Windows) ou install.sh / install.bat (macOS / Linux) : choisissez uniquement votre dossier d’installation et l’emplacement du raccourci.',
      'Au premier lancement, cliquez sur « Démarrer l’essai gratuit de 7 jours » ou collez votre clé officielle DASG-... reçue après commande.',
      'Pour tester sans engagement en ligne, rendez-vous sur /demo (Démo Gratuite Interactive).',
    ],
  },
  {
    titre: '2. Paramétrage de l’Association / ONG & Régime Comptable',
    etapes: [
      'Ouvrez « Paramètres & Licence » dans le menu latéral pour renseigner le nom, le sigle, le numéro de récépissé et l’exercice courant.',
      'Choisissez votre régime SYCEBNL : Système Normal (associations/ONG moyennes et grandes) ou Système Minimal de Trésorerie — SMT (petites associations).',
      'Créez vos collaborateurs avec leurs rôles RBAC (Admin, Direction, Comptable, Chef de Projet, Agent Terrain, Lecture Bailleur).',
    ],
  },
  {
    titre: '3. Programmes, Projets, Subventions & Budgets',
    etapes: [
      'Enregistrez vos Partenaires & Bailleurs, puis créez vos Programmes et Projets avec leurs responsables et zones d’intervention.',
      'Saisissez les Subventions (référence convention, montant accordé, tranches encaissées) et structurez les lignes budgétaires par projet.',
      'Utilisez « Demandes de fonds » pour soumettre, approuver et décaisser : chaque décaissement impute automatiquement la ligne budgétaire, la trésorerie et le journal comptable.',
    ],
  },
  {
    titre: '4. Commandes, Appels d’Offres, Stocks & Personnel RH',
    etapes: [
      'Pilotez vos achats transparents dans « Commandes & Marchés » (Appels d’offres, demandes de cotation, bons de commande, attribution et réception).',
      'Suivez vos kits bénéficiaires, intrants et fournitures dans « Stocks & Kits » avec alertes automatiques de seuil minimum.',
      'Gérez votre équipe dans « Personnel (RH) » (contrats CDI/CDD/Consultants/Volontaires, salaires et masse salariale).',
    ],
  },
  {
    titre: '5. Registre Donateurs, Dons, Créances & Dettes',
    etapes: [
      'Inscrivez vos mécènes (particuliers, entreprises, diaspora, fondations) dans « Registre Donateurs » : le cumul de leurs dons est calculé automatiquement.',
      'Enregistrez les dons en numéraire, dons en nature et dotations dans « Dotations & Dons » avec numéro de reçu fiscal.',
      'Suivez vos créances bailleurs et dettes fournisseurs dans « Créances & Dettes » et soldez-les en un clic.',
    ],
  },
  {
    titre: '6. Activités, Bénéficiaires, Suivi-Évaluation & Statistiques',
    etapes: [
      'Planifiez vos formations, accompagnements et coachings dans « Activités & Coaching » et enregistrez vos bénéficiaires.',
      'Définissez vos indicateurs d’impact dans « Suivi-Évaluation (S&E) » pour suivre les valeurs cibles vs atteintes.',
      'Consultez « Ratios & Statistiques » (liquidité, efficience, dépendance bailleurs, répartition par genre/catégorie) et exportez vos rapports PDF.',
    ],
  },
  {
    titre: '7. États Financiers Multi-Pays & Sauvegarde Chiffrée',
    etapes: [
      'Dans « États Financiers », sélectionnez le référentiel de votre pays (OHADA SYCEBNL Normal/SMT, Maroc CGNC, Mauritanie PCM, Nigéria IPSAS, Ghana IPSAS) et exportez la liasse complète en PDF (5 pages).',
      'Effectuez régulièrement une sauvegarde chiffrée AES-256-GCM (.dassong-backup) depuis « Paramètres & Licence ».',
    ],
  },
]

export default function GuidePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-surface-border bg-surface sticky top-0 z-30">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            <ArrowLeft className="h-4 w-4" /> Accueil D-ASSONG
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/demo" className="inline-flex items-center gap-1.5 rounded-lg border border-primary px-3 py-1.5 text-xs font-semibold text-primary">
              <PlayCircle className="h-3.5 w-3.5" /> Démo gratuite
            </Link>
            <Link href="/app" className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground">
              Ouvrir D-ASSONG
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 space-y-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-clair px-3 py-1 text-xs font-semibold text-primary">
            <BookOpen className="h-3.5 w-3.5" /> Documentation Officielle D-ASSONG
          </div>
          <h1 className="text-3xl font-extrabold">Guide Utilisateur — D-ASSONG (Local & Multi-OS)</h1>
          <p className="text-sm text-foreground-muted">
            Prise en main rapide pour les Associations, ONG et Fondations · Support DembaSolution : +221 70 848 42 98 · support@dembasolution.com
          </p>
        </div>

        <div className="space-y-5">
          {SECTIONS.map((s) => (
            <section key={s.titre} className="rounded-2xl border border-surface-border bg-surface p-6 space-y-3">
              <h2 className="text-lg font-bold text-primary">{s.titre}</h2>
              <ul className="space-y-2 text-sm text-foreground-muted">
                {s.etapes.map((e) => (
                  <li key={e} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{e}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}

