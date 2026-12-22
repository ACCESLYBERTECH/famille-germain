import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { estAdminOuDeveloppeur } from '@/lib/acces'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Effacer une demande REFUSÉE : supprime le compte ET son accès de connexion,
// pour que la personne puisse se réinscrire avec le même courriel et le même # Amway.
// Seulement pour les comptes au statut « refuse » (jamais un PCI actif ou inactif).
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    const { data: moi } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (!estAdminOuDeveloppeur(moi?.role)) return NextResponse.json({ error: 'Réservé à l\'administration' }, { status: 403 })

    const { id } = await request.json()
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Demande invalide' }, { status: 400 })

    const { data: compte } = await supabaseAdmin.from('comptes').select('id, statut').eq('id', id).single()
    if (!compte) return NextResponse.json({ error: 'Compte introuvable' }, { status: 404 })
    if (compte.statut !== 'refuse') return NextResponse.json({ error: 'Seule une demande refusée peut être effacée' }, { status: 400 })

    const { error: errCompte } = await supabaseAdmin.from('comptes').delete().eq('id', id)
    if (errCompte) {
      console.error('Effacer demande (compte) :', errCompte)
      const detail = errCompte.code === '42501'
        ? 'le serveur n\'a pas le droit d\'effacer (lancer sql/droit-effacer-demandes.sql dans Supabase).'
        : errCompte.code === '23503'
          ? 'des billets ou d\'autres données sont encore reliés à ce compte.'
          : errCompte.message
      return NextResponse.json({ error: `Impossible d'effacer ce compte : ${detail}` }, { status: 409 })
    }
    const { error: errAuth } = await supabaseAdmin.auth.admin.deleteUser(id)
    if (errAuth && !/not found/i.test(errAuth.message)) {
      console.error('Effacer demande (accès) :', errAuth)
      return NextResponse.json({ error: 'Le compte est effacé, mais pas son accès de connexion. Réessayez ou contactez le développeur.' }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Erreur effacer demande :', e)
    return NextResponse.json({ error: 'Erreur lors de l\'effacement' }, { status: 500 })
  }
}
