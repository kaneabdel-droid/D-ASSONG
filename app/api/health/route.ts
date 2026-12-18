import { NextResponse } from 'next/server'

export function GET() {
  return NextResponse.json({ ok: true, app: 'D-ASSONG', version: '1.0.0' })
}

