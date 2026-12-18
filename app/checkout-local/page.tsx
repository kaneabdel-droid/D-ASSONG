'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MessageCircle, ShieldCheck } from 'lucide-react'
import { DASSONG_PLANS, formatFcfa, type LicensePlanId } from '@/lib/tarifs'

export default function CheckoutLocalPage() {
  const [plan, setPlan] = useState<LicensePlanId>('illimitee')
  const [orgNom, setOrgNom] = useState('')
  const [tel, setTel] = useState('')
  const [deviceId, setDeviceId] = useState('')

  const selected = DASSONG_PLANS[plan]
  const waText = encodeURIComponent(
    `Bonjour DembaSolution, je souhaite acquérir une licence D-ASSONG (${selected.nom} — ${formatFcfa(selected.prixFcfa)}).\nOrganisation : ${orgNom || 'N/A'}\nTéléphone : ${tel || 'N/A'}\nID Poste : ${deviceId || 'À communiquer'}`
  )
  const waHref = `https://wa.me/221708484298?text=${waText}`

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-surface-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-extrabold text-primary">D-ASSONG</Link>
          <Link href="/tarifs" className="text-sm font-medium text-foreground-muted hover:text-foreground">← Retour aux tarifs</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <h1 className="text-2xl font-extrabold">Commande de Licence Locale D-ASSONG</h1>

        <div className="rounded-2xl border border-surface-border bg-surface p-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {(['annuelle', 'illimitee'] as LicensePlanId[]).map((id) => {
              const p = DASSONG_PLANS[id]
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPlan(id)}
                  className={`rounded-xl border p-4 text-left transition ${plan === id ? 'border-primary bg-accent-clair/30' : 'border-surface-border'}`}
                >
                  <div className="font-bold">{p.nom}</div>
                  <div className="text-lg font-extrabold text-primary">{formatFcfa(p.prixFcfa)}</div>
                </button>
              )
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input value={orgNom} onChange={(e) => setOrgNom(e.target.value)} placeholder="Nom de votre Association / ONG" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={tel} onChange={(e) => setTel(e.target.value)} placeholder="Téléphone / WhatsApp" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            <input value={deviceId} onChange={(e) => setDeviceId(e.target.value)} placeholder="ID Poste (ex: DEV-ABCD1234, optionnel)" className="rounded-lg border border-surface-border px-3 py-2 text-sm sm:col-span-2" />
          </div>

          <div className="rounded-lg bg-sidebar p-4 text-sm space-y-1">
            <div className="flex items-center gap-2 font-semibold text-primary">
              <ShieldCheck className="h-4 w-4" /> Attribution immédiate après règlement
            </div>
            <p className="text-xs text-foreground-muted">
              Wave / Orange Money / Virement bancaire : envoyez votre demande sur WhatsApp (+221 70 848 42 98) ou à support@dembasolution.com pour recevoir votre clé signée `DASG-...`.
            </p>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-success px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" /> Finaliser via WhatsApp DembaSolution ({formatFcfa(selected.prixFcfa)})
          </a>
        </div>
      </main>
    </div>
  )
}

