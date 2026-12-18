import crypto from 'crypto'
import type { NextRequest } from 'next/server'

const PROBE_PATHS = [
  '/.env',
  '/.git',
  '/wp-admin',
  '/wp-login.php',
  '/phpmyadmin',
  '/xmlrpc.php',
  '/.well-known/security.txt.bak',
  '/config.php',
  '/actuator',
]

const SCRAPER_AGENTS = [
  'gptbot',
  'claudebot',
  'ccbot',
  'bytespider',
  'google-extended',
  'perplexitybot',
  'scrapy',
  'httrack',
  'sqlmap',
  'nikto',
]

export function isSuspiciousProbe(pathname: string, userAgent: string | null): boolean {
  const p = pathname.toLowerCase()
  if (PROBE_PATHS.some((bad) => p.startsWith(bad) || p.includes('/.env') || p.includes('/.git'))) {
    return true
  }
  const ua = (userAgent || '').toLowerCase()
  if (ua && SCRAPER_AGENTS.some((bot) => ua.includes(bot))) {
    return true
  }
  return false
}

// Limitation de débit en mémoire (fenêtre glissante) pour protéger /login, /admin/login et /api/admin/*
const rateBuckets = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(key: string, maxRequests = 15, windowMs = 60_000): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  const entry = rateBuckets.get(key)
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSec: 0 }
  }
  entry.count += 1
  if (entry.count > maxRequests) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) }
  }
  return { allowed: true, retryAfterSec: 0 }
}

// Vérification CSRF / Origine sur les mutations API
export function verifySameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (!origin || !host) return true // Requêtes serveur-à-serveur ou même origine sans header Origin
  try {
    const originHost = new URL(origin).host
    return originHost === host
  } catch {
    return false
  }
}

// Signature HMAC-SHA256 des cookies de session Super Admin
function getAdminSecret(): string {
  return process.env.ADMIN_SESSION_SECRET?.trim() || 'demba-assong-dev-secret-change-in-prod'
}

export function createAdminSessionToken(username: string): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000 // 12h
  const payload = Buffer.from(JSON.stringify({ u: username, exp }), 'utf8').toString('base64url')
  const sig = crypto.createHmac('sha256', getAdminSecret()).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

export function verifyAdminSessionToken(token: string | undefined | null): { valid: boolean; username?: string } {
  if (!token) return { valid: false }
  const parts = token.split('.')
  if (parts.length !== 2) return { valid: false }
  const [payload, sig] = parts
  const expectedSig = crypto.createHmac('sha256', getAdminSecret()).update(payload).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false }
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { u: string; exp: number }
    if (!data.u || !data.exp || Date.now() > data.exp) return { valid: false }
    return { valid: true, username: data.u }
  } catch {
    return { valid: false }
  }
}

