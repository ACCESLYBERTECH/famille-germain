import { NextResponse } from 'next/server'
import { getT } from '@/i18n/serveur'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { idsDuGroupe, parLots } from '@/lib/paquets'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Donner ou retirer l'accès aux conférences Leadership (page Platines et plus)
// - N'importe quel leader au-dessus du PCI dans l'arbre peut le faire (pas seulement son leader direct)
// - Jamais pour un PCI hors de son organisation (vérifié avec get_groupe_ids)
// - Les leaders ont toujours l'accès : seuls les comptes « pci » sont modifiés
export async function POST(request: Request) {
  const te = (await getT()).erreursLeader
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: te.nonAutorise }, { status: 401 })

    const { data: compte } = await supabase.from('comptes').select('role, statut').eq('id', user.id).single()
    const estLeaderActif = compte?.role === 'leader' && compte?.statut === 'actif'
    const estAdmin = compte?.role === 'admin'
    if (!estLeaderActif && !estAdmin) return NextResponse.json({ error: te.nonAutorise }, { status: 401 })

    const corps = await request.json()
    const ids: string[] = Array.isArray(corps.ids) ? corps.ids : corps.id ? [corps.id] : []
    const acces = corps.acces === true
    if (ids.length === 0 || ids.length > 1000 || ids.some(i => typeof i !== 'string')) {
      return NextResponse.json({ error: te.aucunPciChoisi }, { status: 400 })
    }

    // Chaque PCI doit faire partie de l'organisation du leader (tous les niveaux en dessous)
    if (!estAdmin) {
      const permis = new Set(await idsDuGroupe(supabaseAdmin, user.id))
      if (ids.some(i => !permis.has(i))) {
        return NextResponse.json({ error: te.horsOrganisation }, { status: 403 })
      }
    }

    const { data: cibles, error: erreurCibles } = await parLots<{ id: string }>(ids, lot => supabaseAdmin
      .from('comptes').select('id').in('id', lot).eq('role', 'pci').order('id'))
    if (erreurCibles) return NextResponse.json({ error: erreurCibles.message }, { status: 500 })
    const idsPci = (cibles ?? []).map(c => c.id)
    if (idsPci.length === 0) {
      return NextResponse.json({ error: te.leadersDejaAcces }, { status: 400 })
    }

    for (let i = 0; i < idsPci.length; i += 300) {
      const { error } = await supabaseAdmin.from('comptes').update({ acces_leadership: acces }).in('id', idsPci.slice(i, i + 300))
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, nombre: idsPci.length, ids: idsPci, acces })
  } catch (error: any) {
    console.error('Erreur accès Leadership:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
