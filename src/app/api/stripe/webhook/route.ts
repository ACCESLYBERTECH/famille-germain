import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { creerBilletsDuPaiement } from '@/lib/billetsStripe'

// Webhook Stripe — compte BILLETS
// Stripe avertit le site à chaque paiement réussi, même si l'acheteur a perdu le réseau
// ou fermé son téléphone avant d'arriver sur la page de confirmation.
// Les billets manquants sont alors créés (sans doublon, voir src/lib/billetsStripe.ts).
// Dans Stripe : Développeurs → Webhooks → https://www.acceslybertech.com/api/stripe/webhook
// Événement : payment_intent.succeeded — secret dans STRIPE_WEBHOOK_SECRET (Vercel)

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    console.error('Webhook Billets : STRIPE_WEBHOOK_SECRET manquant')
    return NextResponse.json({ error: 'Webhook non configuré' }, { status: 500 })
  }

  // Le corps doit rester tel quel pour vérifier la signature de Stripe
  const corps = await request.text()
  let evenement: Stripe.Event
  try {
    evenement = stripe.webhooks.constructEvent(corps, request.headers.get('stripe-signature') ?? '', secret)
  } catch (e) {
    console.error('Webhook Billets : signature invalide', e)
    return NextResponse.json({ error: 'Signature invalide' }, { status: 400 })
  }

  if (evenement.type === 'payment_intent.succeeded') {
    try {
      await creerBilletsDuPaiement(evenement.data.object as Stripe.PaymentIntent)
    } catch (e) {
      // 500 : Stripe réessaiera plus tard (rien n'est créé en double)
      console.error('Webhook Billets : erreur de création', e)
      return NextResponse.json({ error: 'Erreur' }, { status: 500 })
    }
  }
  return NextResponse.json({ recu: true })
}
