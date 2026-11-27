import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { envoyerMessageContact } from '@/lib/email'
import { getLangue } from '@/i18n/serveur'

const ROLES: Record<string, string> = { pci: 'PCI', leader: 'Leader (Platines et plus)', admin: 'Administrateur', developpeur: 'Développeur', portier: 'Portier' }

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Page Contact : envoie le message du PCI connecté à l'administrateur
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const corps = await request.json().catch(() => ({}))
    const sujet = String(corps.sujet ?? '').trim().slice(0, 200)
    const message = String(corps.message ?? '').trim().slice(0, 5000)
    if (!sujet || !message) return NextResponse.json({ error: 'Champs manquants' }, { status: 400 })

    const { data: compte } = await supabase
      .from('comptes')
      .select('prenom_1, nom_1, prenom_2, nom_2, courriel, numero_amway, role, leader_id')
      .eq('id', user.id)
      .single()
    if (!compte) return NextResponse.json({ error: 'Compte introuvable' }, { status: 404 })

    let leader: string | null = null
    if (compte.leader_id) {
      const { data: l } = await supabaseAdmin.from('comptes').select('prenom_1, nom_1').eq('id', compte.leader_id).single()
      if (l) leader = `${l.prenom_1 ?? ''} ${l.nom_1 ?? ''}`.trim()
    }

    const nom1 = `${compte.prenom_1 ?? ''} ${compte.nom_1 ?? ''}`.trim()
    const nom2 = `${compte.prenom_2 ?? ''} ${compte.nom_2 ?? ''}`.trim()

    await envoyerMessageContact({
      nomPCI: nom2 ? `${nom1} et ${nom2}` : nom1,
      courrielPCI: compte.courriel ?? user.email ?? '',
      numeroAmway: compte.numero_amway ?? null,
      role: ROLES[compte.role] ?? compte.role,
      leader,
      langue: await getLangue(),
      sujet,
      message,
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Erreur contact :', e)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
