import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { COOKIE_LANGUE, estLangue } from '@/i18n/types'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const UN_AN = 60 * 60 * 24 * 365

// POST { langue: 'fr' | 'en' } : la bascule FR | EN
//   → cookie (pour l'affichage) + fiche de la personne connectée (pour ses courriels et ses PDF)
// POST { sync: true } : juste après la connexion
//   → si la personne a choisi une langue avant de se connecter, on la garde dans sa fiche ;
//     sinon on reprend la langue de sa fiche (ex. nouvel appareil)
export async function POST(request: Request) {
  const corps = await request.json().catch(() => ({}))
  const magasin = await cookies()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let langue = estLangue(corps.langue) ? corps.langue : null

  if (corps.sync && user) {
    const dansCookie = magasin.get(COOKIE_LANGUE)?.value
    if (estLangue(dansCookie)) {
      langue = dansCookie
    } else {
      const { data: compte } = await supabaseAdmin.from('comptes').select('langue').eq('id', user.id).maybeSingle()
      langue = estLangue(compte?.langue) ? compte!.langue : null
    }
  }

  if (!langue) return NextResponse.json({ ok: true })

  magasin.set(COOKIE_LANGUE, langue, { path: '/', maxAge: UN_AN, sameSite: 'lax' })
  if (user) {
    // Si la colonne n'existe pas encore (SQL pas lancé), on ignore simplement l'erreur
    await supabaseAdmin.from('comptes').update({ langue }).eq('id', user.id)
  }
  return NextResponse.json({ ok: true, langue })
}
