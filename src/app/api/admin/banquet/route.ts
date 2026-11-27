import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { estAdminOuDeveloppeur } from '@/lib/acces'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { data: compte } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (!estAdminOuDeveloppeur(compte?.role)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { action, evenement_id, nom, nom_en, prix, banquet_id } = await request.json()
    const nomEn = typeof nom_en === 'string' && nom_en.trim() ? nom_en.trim() : null

    if (action === 'creer') {
      const { error } = await supabaseAdmin.from('banquets').insert({
        evenement_id,
        nom,
        nom_en: nomEn,
        prix: parseFloat(prix),
        statut: 'actif',
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    if (action === 'modifier') {
      const { error } = await supabaseAdmin.from('banquets').update({ nom, nom_en: nomEn, prix: parseFloat(prix) }).eq('id', banquet_id)
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    if (action === 'supprimer') {
      const { error } = await supabaseAdmin.from('banquets').delete().eq('id', banquet_id)
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Action inconnue' }, { status: 400 })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}