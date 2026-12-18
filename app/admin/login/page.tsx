'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'

export default function AdminLoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error || 'Connexion refusée.')
        return
      }
      router.push('/admin/licences')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl border border-surface-border bg-surface p-6 shadow-md space-y-4">
        <div className="flex items-center gap-2 text-primary">
          <ShieldCheck className="h-6 w-6" />
          <h1 className="text-lg font-bold">Super Admin D-ASSONG</h1>
        </div>
        <p className="text-xs text-foreground-muted">Accès réservé à l’émission de licences locales `DASG-...` (Suite Demba).</p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe Super Admin"
          required
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        {error && <p className="text-xs font-medium text-danger">{error}</p>}
        <button disabled={loading} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
          {loading ? 'Vérification...' : 'Accéder à la console licences'}
        </button>
      </form>
    </div>
  )
}

