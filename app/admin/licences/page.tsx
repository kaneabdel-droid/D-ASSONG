import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyAdminSessionToken } from '@/lib/security'
import LicencesClient from './LicencesClient'

export const dynamic = 'force-dynamic'

export default async function AdminLicencesPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('dassong_admin_session')?.value
  const session = verifyAdminSessionToken(token)
  if (!session.valid) {
    redirect('/admin/login')
  }
  const hasSigningKey = Boolean(process.env.DASSONG_LICENSE_PRIVATE_KEY_JWK?.trim())
  return <LicencesClient hasSigningKey={hasSigningKey} />
}

