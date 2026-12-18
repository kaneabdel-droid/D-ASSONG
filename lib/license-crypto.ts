'use client'

export type LocalLicensePlan = 'annuelle' | 'illimitee'
export type LocalPaymentStatus = 'full' | 'tranche_1' | 'suspended' | 'trial'

export const TRIAL_DURATION_DAYS = 7

export type LicensePayload = {
  v: number
  id: string
  org: string
  plan: LocalLicensePlan
  maxDevices: number
  pay: LocalPaymentStatus
  total: number
  paid: number
  rem: number
  due: string | null // Date d'expiration (pour annuelle ou trial ou tranche_1)
  dev: string | null
  iat: string
}

export type UpdateCodePayload = {
  type: 'update'
  v: string
  notes: string
  url: string | null
  iat: string
}

export type LicenseEvaluation =
  | { state: 'missing'; message: string }
  | { state: 'invalid'; message: string }
  | { state: 'device_mismatch'; message: string }
  | { state: 'clock_tampered'; message: string }
  | { state: 'suspended'; message: string; remainingAmount: number; dueDate: string | null }
  | { state: 'trial_active'; daysLeft: number; expiresAt: string }
  | { state: 'trial_expired'; message: string; expiredAt: string }
  | { state: 'annual_expired'; message: string; expiredAt: string }
  | { state: 'active_annual'; daysLeft: number; expiresAt: string }
  | { state: 'active_tranche1'; daysLeft: number; remainingAmount: number; dueDate: string }
  | { state: 'active_unlimited' }

// Clé publique ECDSA P-256 D-ASSONG Local (vérification uniquement)
const PUBLIC_KEY_JWK: JsonWebKey = {
  kty: 'EC',
  x: 'ZI0FPe3r5-OVhN7eU_ZEB9M9Ss-mH0Az7o0i5RXO274',
  y: 'OlE_yftwnuUtg7CxyHkJiG8KIG_PriPr1mk65IHGIzo',
  crv: 'P-256',
}

function base64UrlToUint8Array(b64url: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4)
  const b64 = (b64url + pad).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(b64)
  const buf = new ArrayBuffer(raw.length)
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i)
  }
  return bytes
}

async function verifyEcdsaSignature(payloadB64: string, sigB64: string): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      PUBLIC_KEY_JWK,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    )
    const sigBytes = base64UrlToUint8Array(sigB64)
    const dataBytes = new TextEncoder().encode(payloadB64)
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, sigBytes, dataBytes)
  } catch {
    return false
  }
}

export async function verifyLicenseKey(rawKey: string): Promise<{ valid: boolean; payload?: LicensePayload; error?: string }> {
  const cleaned = rawKey.trim()
  if (!cleaned.startsWith('DASG-')) {
    return { valid: false, error: 'Format de clé invalide (doit commencer par DASG-).' }
  }
  const body = cleaned.slice('DASG-'.length)
  const parts = body.split('.')
  if (parts.length !== 2) return { valid: false, error: 'Structure de clé invalide.' }
  const [payloadB64, sigB64] = parts
  const ok = await verifyEcdsaSignature(payloadB64, sigB64)
  if (!ok) return { valid: false, error: 'Signature cryptographique invalide : clé falsifiée ou corrompue.' }
  try {
    const json = new TextDecoder().decode(base64UrlToUint8Array(payloadB64))
    const payload = JSON.parse(json) as LicensePayload
    if (!payload.id || !payload.org || !payload.plan || !payload.maxDevices) {
      return { valid: false, error: 'Données de licence incomplètes.' }
    }
    return { valid: true, payload }
  } catch {
    return { valid: false, error: 'Impossible de décoder le contenu de la licence.' }
  }
}

export function evaluateLicensePayload(payload: LicensePayload | null, currentDeviceId: string, lastSeenIso: string | null): LicenseEvaluation {
  if (!payload) return { state: 'missing', message: 'Aucune licence active sur ce poste.' }

  const now = Date.now()
  if (lastSeenIso) {
    const lastSeen = Date.parse(lastSeenIso)
    if (!Number.isNaN(lastSeen) && now + 10 * 60 * 1000 < lastSeen) {
      return { state: 'clock_tampered', message: 'Anomalie d’horloge système détectée. Veuillez rétablir la date/heure exacte.' }
    }
  }

  if (payload.dev && payload.dev !== currentDeviceId) {
    return { state: 'device_mismatch', message: `Cette licence est liée à un autre poste (${payload.dev}).` }
  }

  if (payload.pay === 'suspended') {
    return {
      state: 'suspended',
      message: 'Licence suspendue. Contactez DembaSolution (+221 70 848 42 98).',
      remainingAmount: payload.rem,
      dueDate: payload.due,
    }
  }

  if (payload.pay === 'trial') {
    const exp = payload.due ? Date.parse(payload.due) : 0
    if (!exp || now > exp) {
      return { state: 'trial_expired', message: 'Période d’essai de 7 jours expirée.', expiredAt: payload.due || '' }
    }
    const daysLeft = Math.max(1, Math.ceil((exp - now) / (24 * 60 * 60 * 1000)))
    return { state: 'trial_active', daysLeft, expiresAt: payload.due || '' }
  }

  if (payload.pay === 'tranche_1' && payload.due) {
    const exp = Date.parse(payload.due)
    const daysLeft = Math.ceil((exp - now) / (24 * 60 * 60 * 1000))
    if (daysLeft <= 0) {
      return {
        state: 'suspended',
        message: 'Échéance de la 2e tranche dépassée.',
        remainingAmount: payload.rem,
        dueDate: payload.due,
      }
    }
    return { state: 'active_tranche1', daysLeft, remainingAmount: payload.rem, dueDate: payload.due }
  }

  if (payload.plan === 'annuelle') {
    const exp = payload.due ? Date.parse(payload.due) : Date.parse(payload.iat) + 365 * 24 * 60 * 60 * 1000
    if (now > exp) {
      return { state: 'annual_expired', message: 'Licence annuelle expirée. Renouvelez pour continuer.', expiredAt: new Date(exp).toISOString().slice(0, 10) }
    }
    const daysLeft = Math.max(1, Math.ceil((exp - now) / (24 * 60 * 60 * 1000)))
    return { state: 'active_annual', daysLeft, expiresAt: new Date(exp).toISOString().slice(0, 10) }
  }

  return { state: 'active_unlimited' }
}

export function createTrialLicensePayload(orgName: string, deviceId: string): LicensePayload {
  const now = new Date()
  const expires = new Date(now.getTime() + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000)
  return {
    v: 1,
    id: `TRIAL-${deviceId.replace(/^DEV-/, '')}`,
    org: orgName.trim() || 'Mon Association / ONG (Essai)',
    plan: 'illimitee',
    maxDevices: 1,
    pay: 'trial',
    total: 0,
    paid: 0,
    rem: 0,
    due: expires.toISOString(),
    dev: deviceId,
    iat: now.toISOString().slice(0, 10),
  }
}

