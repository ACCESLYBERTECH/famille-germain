import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getT } from '@/i18n/serveur'
import { lireReglage, REGLAGE_CO_PCI } from '@/lib/reglages'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Ajouter, corriger ou retirer le co-PCI d'un dossier (page Platines et plus)
// - Seulement quand l'admin a ouvert l'interrupteur « Les leaders peuvent modifier le co-PCI »
// - N'importe quel leader au-dessus du PCI dans l'arbre (jamais hors de son organisation)
// - Seuls prenom_2 et nom_2 changent ; on note qui a fait la modification et quand
export async function POST(request: Request) {
  const te = (await getT()).erreursLeader
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: te.nonAutorise }, { status: 401 })

    const { data: moi } = await supabaseAdmin.from('comptes').select('role, statut').eq('id', user.id).single()
    const estAdmin = moi?.role === 'admin'
    if (!estAdmin && !(moi?.role === 'leader' && moi?.statut === 'actif')) {
      return NextResponse.json({ error: te.reserveLeaders }, { status: 403 })
    }
    if (!estAdmin && !(await lireReglage(REGLAGE_CO_PCI))) {
      return NextResponse.json({ error: te.coPciFerme }, { status: 403 })
    }

    const corps = await request.json().catch(() => ({}))
    const id = typeof corps.id === 'string' ? corps.id : ''
    const prenom = String(corps.prenom_2 ?? '').trim().slice(0, 80)
    const nom = String(corps.nom_2 ?? '').trim().slice(0, 80)
    if (!id) return NextResponse.json({ error: te.aucunPciChoisi }, { status: 400 })
    // Les deux remplis (ajouter / corriger) ou les deux vides (retirer)
    if ((prenom && !nom) || (!prenom && nom)) {
      return NextResponse.json({ error: te.coPciIncomplet }, { status: 400 })
    }

    if (!estAdmin) {
      const { data: groupeIds } = await supabaseAdmin.rpc('get_groupe_ids', { leader_uuid: user.id })
      const permis = new Set((groupeIds ?? []).map((r: { compte_id: string }) => r.compte_id))
      if (!permis.has(id)) return NextResponse.json({ error: te.horsOrganisation }, { status: 403 })
    }

    const { error } = await supabaseAdmin
      .from('comptes')
      .update({
        prenom_2: prenom || null,
        nom_2: nom || null,
        co_pci_modifie_par: user.id,
        co_pci_modifie_le: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) throw error

    return NextResponse.json({ ok: true, prenom_2: prenom || null, nom_2: nom || null })
  } catch (e) {
    console.error('Erreur co-PCI :', e)
    return NextResponse.json({ error: te.erreurServeur }, { status: 500 })
  }
}
