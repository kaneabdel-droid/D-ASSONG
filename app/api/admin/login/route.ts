import { NextResponse, type NextRequest } from 'next/server'
import { createAdminSessionToken } from '@/lib/security'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const password = String(body?.password || '')
  const expected = process.env.ADMIN_ACCESS_PASSWORD?.trim() || 'DembaAdmin@2026!'

  if (!password || password !== expected) {
    return NextResponse.json({ error: 'Mot de passe Super Admin incorrect.' }, { status: 401 })
  }

  const token = createAdminSessionToken('superadmin')
  const res = NextResponse.json({ success: true })
  res.cookies.set('dassong_admin_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 12 * 60 * 60,
  })
  return res
}

