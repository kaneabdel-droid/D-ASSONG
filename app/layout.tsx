import type { Metadata } from 'next'
import './globals.css'
import { ClientSecurityShield } from '@/components/ClientSecurityShield'

export const metadata: Metadata = {
  title: 'D-ASSONG — Gestion Complète des Associations & ONG (SYCEBNL)',
  description:
    'Application locale de gestion des associations et ONG : subventions, budgets, projets, demandes de fonds, trésorerie, comptabilité SYCEBNL (Normal & SMT), dons, activités et bénéficiaires. Suite DembaSolution.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-background text-foreground">
        <ClientSecurityShield />
        {children}
      </body>
    </html>
  )
}

