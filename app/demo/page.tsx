import { DAssongApp } from '@/components/dassong/DAssongApp'

export const metadata = {
  title: 'Démo Gratuite Interactive — D-ASSONG',
  description: 'Testez gratuitement D-ASSONG en ligne : subventions, budgets, projets, demandes de fonds, trésorerie et états financiers SYCEBNL.',
}

export default function DemoPage() {
  return <DAssongApp initialDemo />
}

