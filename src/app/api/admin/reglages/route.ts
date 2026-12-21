import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { REGLAGE_CO_PCI, REGLAGE_PLATEFORME } from '@/lib/reglages'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Seuls ces interrupteurs peuvent être changés
const CLES_PERMISES = [REGLAGE_CO_PCI, REGLAGE_PLATEFORME]

// Ouvrir ou fermer un interrupteur du site (admin seulement)
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    const { data: moi } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (moi?.role !== 'admin') return NextResponse.json({ error: 'Réservé à l\'administrateur' }, { status: 403 })

    const { cle, valeur } = await request.json()
    if (!CLES_PERMISES.includes(cle) || typeof valeur !== 'boolean') {
      return NextResponse.json({ error: 'Réglage invalide' }, { status: 400 })
    }
    const { error } = await supabaseAdmin
      .from('reglages')
      .upsert({ cle, valeur, modifie_le: new Date().toISOString() })
    if (error) throw error
    return NextResponse.json({ ok: true, valeur })
  } catch (e) {
    console.error('Erreur réglage :', e)
    return NextResponse.json({ error: 'Erreur lors de la sauvegarde. Les scripts sql/co-pci-leaders.sql et sql/plateforme-ouverte.sql ont-ils été lancés?' }, { status: 500 })
  }
}
