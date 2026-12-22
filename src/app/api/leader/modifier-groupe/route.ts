import { NextResponse } from 'next/server'
import { getT } from '@/i18n/serveur'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { cleGroupe } from '@/lib/groupes'
import { parLots } from '@/lib/paquets'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Change le groupe d'un ou plusieurs PCI
// Règle : un leader classe SEULEMENT ses propres PCI (ceux qui l'ont choisi comme leader).
// Les PCI de ses leaders en dessous restent visibles, mais leur groupe appartient à leur leader.
export async function POST(request: Request) {
  const te = (await getT()).erreursLeader
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: te.nonAutorise }, { status: 401 })

    const { data: compte } = await supabase.from('comptes').select('role, statut').eq('id', user.id).single()
    const estAdmin = compte?.role === 'admin'
    if (!estAdmin && (compte?.role !== 'leader' || compte?.statut !== 'actif')) {
      return NextResponse.json({ error: te.nonAutorise }, { status: 401 })
    }

    const corps = await request.json()
    // Un seul PCI ({ id }) ou plusieurs ({ ids: [...] })
    const ids: string[] = Array.isArray(corps.ids) ? corps.ids : corps.id ? [corps.id] : []
    if (ids.length === 0 || ids.length > 1000 || ids.some(id => typeof id !== 'string')) {
      return NextResponse.json({ error: te.aucunPciSelectionne }, { status: 400 })
    }

    const groupe = cleGroupe(typeof corps.groupe === 'string' ? corps.groupe : '')
    if (groupe.length > 120) {
      return NextResponse.json({ error: te.groupeTropLong }, { status: 400 })
    }

    if (!estAdmin) {
      const { data: proprietaires } = await parLots<{ id: string; leader_id: string | null }>(ids, lot => supabaseAdmin
        .from('comptes')
        .select('id, leader_id')
        .in('id', lot)
        .order('id'))
      const tousAMoi = (proprietaires ?? []).length === ids.length &&
        (proprietaires ?? []).every((p: { leader_id: string | null }) => p.leader_id === user.id)
      if (!tousAMoi) {
        return NextResponse.json({ error: te.seulementVosPci }, { status: 403 })
      }
    }

    for (let i = 0; i < ids.length; i += 300) {
      const { error } = await supabaseAdmin
        .from('comptes')
        .update({ groupe: groupe || null })
        .in('id', ids.slice(i, i + 300))
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, groupe: groupe || null, nombre: ids.length })
  } catch (error: any) {
    console.error('Erreur modifier groupe:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
