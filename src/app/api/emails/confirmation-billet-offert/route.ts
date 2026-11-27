import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { envoyerConfirmationBillet } from '@/lib/email'
import { estLangue, texteLangue } from '@/i18n'
import { dateLongue } from '@/i18n/format'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Courriel « Billet offert » (envoyé par l'admin), dans la langue du PCI
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    const { data: moi } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (moi?.role !== 'admin') return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })

    const { prenom, nom, email, evenement, ville, evenementId } = await request.json()
    const { data: pci } = await supabaseAdmin.from('comptes').select('langue').eq('courriel', email).maybeSingle()
    const langue = estLangue(pci?.langue) ? pci.langue : 'fr'

    // Nom et date de l'événement dans la langue du PCI
    const { data: ev } = evenementId
      ? await supabaseAdmin.from('evenements').select('nom, nom_en, date_debut').eq('id', evenementId).maybeSingle()
      : { data: null }

    await envoyerConfirmationBillet({
      prenom,
      nom,
      email,
      evenement: ev ? texteLangue(langue, ev.nom, ev.nom_en) : evenement,
      ville,
      date: ev?.date_debut ? dateLongue(ev.date_debut.split('T')[0], langue) : '',
      prix: '0.00',
      langue,
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Erreur email billet offert:', error)
    return NextResponse.json({ error: 'Erreur envoi email' }, { status: 500 })
  }
}
