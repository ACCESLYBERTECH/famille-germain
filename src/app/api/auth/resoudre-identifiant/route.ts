import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getT } from '@/i18n/serveur'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: Request) {
  try {
    const { identifiant } = await request.json()
    const t = (await getT()).connexion

    if (!identifiant) {
      return NextResponse.json({ error: t.identifiantRequis }, { status: 400 })
    }

    // Chercher dans portiers_comptes
    const { data: portier } = await supabaseAdmin
      .from('portiers_comptes')
      .select('identifiant, actif')
      .eq('identifiant', identifiant.toUpperCase().trim())
      .single()

    if (!portier) {
      return NextResponse.json({ error: t.identifiantIntrouvable }, { status: 404 })
    }

    if (!portier.actif) {
      return NextResponse.json({ error: t.portierDesactive }, { status: 403 })
    }

    // Retourner le courriel généré
    const courriel = `${identifiant.toLowerCase().trim().replace(/\s+/g, '-')}@acceslybertech.com`
    return NextResponse.json({ courriel })

  } catch (error: any) {
    console.error('Erreur résolution identifiant:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}