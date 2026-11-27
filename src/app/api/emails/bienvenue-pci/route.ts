import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { envoyerBienvenuePCI } from '@/lib/email'
import { estAdminOuDeveloppeur } from '@/lib/acces'
import { estLangue } from '@/i18n'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Courriel de bienvenue (envoyé quand l'admin approuve un PCI), dans la langue du PCI
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    const { data: moi } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (!estAdminOuDeveloppeur(moi?.role)) return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })

    const { prenom, nom, email } = await request.json()
    const { data: pci } = await supabaseAdmin.from('comptes').select('langue').eq('courriel', email).maybeSingle()
    await envoyerBienvenuePCI(prenom, nom, email, estLangue(pci?.langue) ? pci.langue : 'fr')
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Erreur email bienvenue:', error)
    return NextResponse.json({ error: 'Erreur envoi email' }, { status: 500 })
  }
}
