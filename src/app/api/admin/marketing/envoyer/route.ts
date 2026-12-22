import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { envoyerPromoEvenement } from '@/lib/email'
import { estAdminOuDeveloppeur } from '@/lib/acces'
import { peutVoirEvenement } from '@/lib/leadership'
import { toutesLesLignes } from '@/lib/paquets'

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

    // Par paquets de 1000 : sinon seulement les 1000 premiers recevraient le courriel
    const { data: destinatairesBruts, error: erreurDestinataires } = await toutesLesLignes<{ prenom_1: string | null; courriel: string | null; role: string; acces_leadership: boolean | null; langue: string | null }>(() => supabaseAdmin
      .from('comptes')
      .select('id, prenom_1, courriel, role, acces_leadership, langue')
      .eq('statut', 'actif')
      .eq('consentement_communications', true)
      .in('role', ['pci', 'leader'])
      .order('id'))

    if (erreurDestinataires) {
      return NextResponse.json({ error: erreurDestinataires.message }, { status: 500 })
    }

    // Conférence Leadership : seulement les leaders et les PCI qui ont l'accès
    const destinataires = (destinatairesBruts ?? [])
      .filter(d => !!d.courriel)
      .filter(d => peutVoirEvenement(evenement.acces, d))
      .map(d => ({ prenom: d.prenom_1 ?? '', email: d.courriel as string, langue: d.langue }))

    if (destinataires.length === 0) {
      return NextResponse.json({ error: 'Aucun destinataire consentant trouvé' }, { status: 400 })
    }

    const banquet = (evenement.banquet ?? [])[0] ?? null

    await envoyerPromoEvenement({
      destinataires,
      sujet,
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
        sujet: sujetEn,
        nomEvenement: evenement.nom_en,
        description: evenement.description_en,
        banquetNom: banquet?.nom_en ?? null,
        imageUrl: imageUrlEn || null,
      },
    })

    await supabaseAdmin.from('campagnes_email').insert({
      evenement_id: evenementId,
      evenement_nom: evenement.nom,
      sujet,
      sujet_en: typeof sujetEn === 'string' && sujetEn.trim() ? sujetEn.trim() : null,
      nombre_destinataires: destinataires.length,
      envoye_par: user.id,
    })

    return NextResponse.json({ success: true, nombre: destinataires.length })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
