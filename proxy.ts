import { NextResponse, type NextRequest } from 'next/server'
import { checkRateLimit, isSuspiciousProbe, verifySameOrigin } from '@/lib/security'

const PUBLIC_PATHS = ['/', '/tarifs', '/checkout-local', '/admin/login', '/api/health']

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const ua = request.headers.get('user-agent')

  // 1. Blocage immédiat des sondes et scrapers (403)
  if (isSuspiciousProbe(pathname, ua)) {
    return new NextResponse('Forbidden', { status: 403 })
  }

  // 2. Protection CSRF / Origine sur les mutations API
  if (pathname.startsWith('/api/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: 'Origine non autorisée (CSRF).' }, { status: 403 })
    }
  }

  // 3. Limitation de débit sur les endpoints sensibles
  if (pathname === '/admin/login' || pathname.startsWith('/api/admin')) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
    const rl = checkRateLimit(`${ip}:${pathname}`, 20, 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Trop de tentatives. Réessayez dans ${rl.retryAfterSec}s.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      )
    }
  }

  const response = NextResponse.next({ request })

  // 4. En-tête anti-indexation sur tous les espaces privés et admin
  if (!PUBLIC_PATHS.includes(pathname)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
