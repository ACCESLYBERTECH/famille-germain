import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { envoyerPromoEvenement } from '@/lib/email'
import { estAdminOuDeveloppeur } from '@/lib/acces'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { data: compteRole } = await supabase.from('comptes').select('role').eq('id', user.id).single()
    if (!estAdminOuDeveloppeur(compteRole?.role)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

    const { data: compte } = await supabaseAdmin
      .from('comptes')
      .select('prenom_1, courriel')
      .eq('id', user.id)
      .single()

    if (!compte?.courriel) {
      return NextResponse.json({ error: 'Aucun courriel sur ce compte admin' }, { status: 400 })
    }

    const { evenementId, sujet, sujetEn, imageUrl, imageUrlEn } = await request.json()
    if (!evenementId || !sujet) {
      return NextResponse.json({ error: 'Événement et sujet requis' }, { status: 400 })
    }

    const { data: evenement, error: erreurEvenement } = await supabaseAdmin
      .from('evenements')
      .select('*, paliers:evenement_paliers(*), villes:evenement_villes(*), banquet:banquets(*)')
      .eq('id', evenementId)
      .single()

    if (erreurEvenement || !evenement) {
      return NextResponse.json({ error: 'Événement introuvable' }, { status: 404 })
    }

    const banquet = (evenement.banquet ?? [])[0] ?? null

    // Deux courriels de test : la version française, puis la version anglaise
    const sujetAnglais = typeof sujetEn === 'string' && sujetEn.trim() ? sujetEn.trim() : sujet
    await envoyerPromoEvenement({
      destinataires: [
        { prenom: compte.prenom_1 ?? '', email: compte.courriel, langue: 'fr' },
        { prenom: compte.prenom_1 ?? '', email: compte.courriel, langue: 'en' },
      ],
      sujet: `[TEST FR] ${sujet}`,
      nomEvenement: evenement.nom,
      description: evenement.description ?? '',
      dateDebut: evenement.date_debut,
      dateFin: evenement.date_fin,
      lieu: evenement.lieu ?? '',
      villes: (evenement.villes ?? []).map((v: any) => v.nom_ville),
      acces: evenement.acces,
      aBillets: evenement.a_billets,
      aBanquet: evenement.a_banquet,
      banquetNom: banquet?.nom ?? null,
      banquetPrix: banquet?.prix ?? null,
      paliers: (evenement.paliers ?? []).map((p: any) => ({ prix: p.prix, date_fin: p.date_fin, ordre: p.ordre })),
      imageUrl: imageUrl || undefined,
      lienAchat: `${process.env.NEXT_PUBLIC_APP_URL}/evenements`,
      en: {
        sujet: `[TEST EN] ${sujetAnglais}`,
        nomEvenement: evenement.nom_en,
        description: evenement.description_en,
        banquetNom: banquet?.nom_en ?? null,
        imageUrl: imageUrlEn || null,
      },
    })

    return NextResponse.json({ success: true })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}