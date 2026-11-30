import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Offrir un billet (admin seulement) à un PCI ou à un leader
export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    // Vérifier que c'est un admin
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { data: compte } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (compte?.role !== 'admin') return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { evenement_id, compte_id, nom_pci } = await request.json()
    if (!evenement_id || !compte_id || !nom_pci) {
      return NextResponse.json({ error: 'Veuillez sélectionner un PCI et un événement.' }, { status: 400 })
    }

    // Une conférence sans billet ne peut pas avoir de billet offert
    const { data: evenement } = await supabaseAdmin.from('evenements').select('a_billets').eq('id', evenement_id).single()
    if (!evenement) return NextResponse.json({ error: 'Événement introuvable.' }, { status: 404 })
    if (evenement.a_billets === false) {
      return NextResponse.json({ error: 'Cet événement n\'a pas de billets.' }, { status: 400 })
    }

    // Déjà un billet valide (acheté ou offert) au même nom pour cet événement : on n'en crée pas un 2e
    const { data: existants } = await supabaseAdmin
      .from('billets')
      .select('nom_pci, prix_paye, stripe_payment_intent_id, created_at')
      .eq('evenement_id', evenement_id)
      .eq('compte_id', compte_id)
      .neq('statut', 'rembourse')
    const nom = String(nom_pci).trim().toLowerCase()
    const doublon = (existants ?? []).find(b => (b.nom_pci ?? '').trim().toLowerCase() === nom)
    if (doublon) {
      const date = new Date(doublon.created_at).toLocaleDateString('fr-CA', { timeZone: 'America/Toronto', day: 'numeric', month: 'long', year: 'numeric' })
      const comment = doublon.stripe_payment_intent_id ? `acheté le ${date}` : `offert le ${date}`
      return NextResponse.json({ error: `${nom_pci} a déjà un billet pour cet événement (${comment}). Aucun billet n'a été ajouté.` }, { status: 409 })
    }

    const token = crypto.randomUUID()

    const { error } = await supabase.from('billets').insert({
      evenement_id,
      compte_id,
      nom_pci,
      est_sans_frais: false,
      prix_paye: 0,
      stripe_payment_intent_id: null,
      qr_code_token: token,
      statut: 'vendu',
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Erreur offrir billet:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
