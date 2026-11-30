import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import Stripe from 'stripe'
import { envoyerConfirmationRemboursement } from '@/lib/email'
import { texteLangue, estLangue } from '@/i18n'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Rembourser UN billet (admin seulement)
// Un achat peut contenir plusieurs billets payés ensemble (ex. PCI + co-PCI, même paiement Stripe).
// On rembourse seulement la part de CE billet (prix + taxes + frais), jamais tout le paiement.
// Le dernier billet encore actif d'un achat reçoit le solde exact (évite un écart d'un cent dû aux arrondis).
export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    // Vérifier que c'est un admin
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { data: compte } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (compte?.role !== 'admin') return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { billet_id } = await request.json()

    // Récupérer le billet avec les infos de l'événement et du PCI
    const { data: billet } = await supabaseAdmin
      .from('billets')
      .select('*, evenements(*), comptes!billets_compte_id_fkey(*)')
      .eq('id', billet_id)
      .single()

    if (!billet) return NextResponse.json({ error: 'Billet introuvable' }, { status: 404 })
    if (billet.statut === 'rembourse') return NextResponse.json({ error: 'Billet déjà remboursé' }, { status: 400 })
    if (!billet.stripe_payment_intent_id) return NextResponse.json({ error: 'Aucun paiement Stripe associé (billet sans frais ou offert)' }, { status: 400 })

    // Ce qui reste remboursable sur ce paiement, selon Stripe (en cents)
    const intention = await stripe.paymentIntents.retrieve(billet.stripe_payment_intent_id, { expand: ['latest_charge'] })
    const charge = intention.latest_charge as Stripe.Charge | null
    if (!charge) return NextResponse.json({ error: 'Paiement Stripe introuvable' }, { status: 400 })
    const resteCents = charge.amount - charge.amount_refunded
    if (resteCents <= 0) return NextResponse.json({ error: 'Ce paiement a déjà été entièrement remboursé dans Stripe.' }, { status: 400 })

    // Les autres billets du même achat encore actifs
    const { data: autresActifs } = await supabaseAdmin
      .from('billets')
      .select('id')
      .eq('stripe_payment_intent_id', billet.stripe_payment_intent_id)
      .neq('statut', 'rembourse')
      .neq('id', billet_id)
    const dernierDeLAchat = (autresActifs ?? []).length === 0

    // Part de ce billet : prix_total (prix + taxes + frais) ; sinon reconstruit avec ses morceaux
    const partBillet = Number(billet.prix_total ?? 0) > 0
      ? Number(billet.prix_total)
      : Number(billet.prix_paye ?? 0) + Number(billet.tps ?? 0) + Number(billet.tvq ?? 0) + Number(billet.frais_stripe ?? 0)
    let montantCents = dernierDeLAchat ? resteCents : Math.round(partBillet * 100)
    if (!dernierDeLAchat && montantCents <= 0) {
      return NextResponse.json({ error: 'Montant du billet inconnu : remboursement à faire dans Stripe directement.' }, { status: 400 })
    }
    montantCents = Math.min(montantCents, resteCents)

    // Remboursement partiel ; la clé empêche un double remboursement si on clique deux fois
    await stripe.refunds.create(
      {
        payment_intent: billet.stripe_payment_intent_id,
        amount: montantCents,
        metadata: { billet_id: billet.id, nom_pci: billet.nom_pci ?? '' },
      },
      { idempotencyKey: `remboursement-billet-${billet.id}` }
    )

    // Mettre à jour le statut du billet
    await supabaseAdmin.from('billets').update({ statut: 'rembourse' }).eq('id', billet_id)

    const montant = (montantCents / 100).toFixed(2)

    // Envoyer le courriel de confirmation au PCI, au nom de la personne du billet
    if (billet.comptes?.courriel) {
      // Dans la langue du PCI (celle de son compte)
      const langue = estLangue(billet.comptes.langue) ? billet.comptes.langue : 'fr'
      const [prenomBillet, ...resteNom] = String(billet.nom_pci ?? '').trim().split(/\s+/)
      await envoyerConfirmationRemboursement({
        langue,
        prenom: prenomBillet || billet.comptes.prenom_1,
        nom: prenomBillet ? resteNom.join(' ') : billet.comptes.nom_1,
        email: billet.comptes.courriel,
        evenement: texteLangue(langue, billet.evenements?.nom, billet.evenements?.nom_en),
        ville: billet.evenements?.ville ?? '',
        montant,
      })
    }

    return NextResponse.json({ success: true, montant })
  } catch (error: any) {
    console.error('Erreur remboursement:', error)
    return NextResponse.json({ error: error.message ?? 'Erreur remboursement' }, { status: 500 })
  }
}
