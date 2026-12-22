import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getT } from '@/i18n/serveur'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

const stripeBanquet = new Stripe(process.env.STRIPE_BANQUET_SECRET_KEY!)

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const TAUX_TPS = 0.05
const TAUX_TVQ = 0.09975
const STRIPE_PCT = 0.029
const STRIPE_FIXE = 0.30

function calculerTaxesEtFrais(prixBase: number) {
  const tps = Math.round(prixBase * TAUX_TPS * 100) / 100
  const tvq = Math.round(prixBase * TAUX_TVQ * 100) / 100
  const sousTotalTaxe = prixBase + tps + tvq
  const totalGrossUp = Math.round(((sousTotalTaxe + STRIPE_FIXE) / (1 - STRIPE_PCT)) * 100) / 100
  const fraisStripe = Math.round((totalGrossUp - sousTotalTaxe) * 100) / 100
  return { tps, tvq, fraisStripe, totalGrossUp }
}

export async function POST(request: NextRequest) {
  const te = (await getT()).erreursAchat
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ erreur: te.nonAutorise }, { status: 401 })

    // Sécurité : sur le vrai site, le compte Stripe Banquet doit être en mode réel.
    // Tant qu'il a une clé de TEST, on refuse l'achat (sinon : banquet « payé » avec de l'argent fictif).
    // À activer avant le premier événement avec banquet (avril/mai 2027) — voir PROJET.md
    if (process.env.VERCEL_ENV === 'production' && (process.env.STRIPE_BANQUET_SECRET_KEY ?? '').startsWith('sk_test_')) {
      return NextResponse.json({ erreur: te.banquetPasEncoreOuvert }, { status: 503 })
    }

    const { banquet_id, billet_id, allergies } = await request.json()

    const { data: banquet } = await supabaseAdmin
      .from('banquets')
      .select('*')
      .eq('id', banquet_id)
      .single()

    if (!banquet) return NextResponse.json({ erreur: te.banquetIntrouvable }, { status: 404 })

    const { data: billet } = await supabaseAdmin
      .from('billets')
      .select('*')
      .eq('id', billet_id)
      .eq('compte_id', user.id)
      .eq('est_sans_frais', true)
      .single()

    if (!billet) return NextResponse.json({ erreur: te.billetInvalide }, { status: 403 })

    const { data: banquetExistant } = await supabaseAdmin
      .from('billets_banquets')
      .select('id')
      .eq('billet_id', billet_id)
      .eq('banquet_id', banquet_id)
      .neq('statut', 'rembourse')
      .single()

    if (banquetExistant) return NextResponse.json({ erreur: te.banquetDejaAchete }, { status: 400 })

    const { tps, tvq, fraisStripe, totalGrossUp } = calculerTaxesEtFrais(banquet.prix)

    const paymentIntent = await stripeBanquet.paymentIntents.create({
      amount: Math.round(totalGrossUp * 100),
      currency: 'cad',
      metadata: {
        banquet_id,
        billet_id,
        compte_id: user.id,
        nom_pci: billet.nom_pci,
        prix_base: banquet.prix.toString(),
        tps: tps.toString(),
        tvq: tvq.toString(),
        frais_stripe: fraisStripe.toString(),
        prix_total: totalGrossUp.toString(),
        allergies: allergies ?? '',
      },
    })

    return NextResponse.json({
      client_secret: paymentIntent.client_secret,
      sous_total: banquet.prix,
      tps,
      tvq,
      frais_stripe: fraisStripe,
      prix_total: totalGrossUp,
    })

  } catch (error) {
    console.error('Stripe banquet error:', error)
    return NextResponse.json({ erreur: te.serveur }, { status: 500 })
  }
}
