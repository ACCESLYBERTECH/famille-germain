import { createClient } from '@/utils/supabase/server'
import { aujourdhuiQuebec, etatAffichage, lireLien } from '@/lib/carrousel'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import CompteNonActif from '@/components/CompteNonActif'
import CarrouselAccueil from './CarrouselAccueil'
import { getT, getLangue } from '@/i18n/serveur'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function AccueilPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  const { data: compte } = await supabase
    .from('comptes')
    .select('*')
    .eq('id', user.id)
    .single()

  if (compte?.statut !== 'actif') {
    return <CompteNonActif prenom={compte?.prenom_1 ?? ''} role={compte?.role ?? ''} statut={compte?.statut} />
  }

  // Charger la photo du leader assigné (« Votre leader ») — jamais sa propre photo :
  // le leader tout en haut, qui n'a pas de leader, n'a simplement pas cette diapo
  let photoLeader: { url: string; nom: string; estCouple?: boolean } | null = null

  if (compte?.leader_id && compte.leader_id !== compte.id) {
    const { data: leader } = await supabaseAdmin
      .from('comptes')
      .select('prenom_1, nom_1, prenom_2, nom_2, photo_url, visible_inscription')
      .eq('id', compte.leader_id)
      .single()

    // N'afficher la photo que si le leader est visible
    if (leader?.photo_url && leader?.visible_inscription !== false) {
      const nomComplet = leader.prenom_2 && leader.nom_2
        ? `${leader.prenom_1} ${leader.nom_1} & ${leader.prenom_2} ${leader.nom_2}`
        : `${leader.prenom_1} ${leader.nom_1}`
      const estCouple = !!(leader.prenom_2 && leader.nom_2)
      photoLeader = { url: leader.photo_url, nom: nomComplet, estCouple }
    }
  }

  // Charger les images du carrousel : seulement celles visibles aujourd'hui
  const aujourdhui = aujourdhuiQuebec()
  const { data: toutesImages } = await supabaseAdmin
    .from('carrousel_images')
    .select('*')
    .order('ordre', { ascending: true })
  const imagesVisibles = (toutesImages ?? []).filter(img => etatAffichage(img, aujourdhui) === 'visible')

  // Une image liée à un événement terminé ou désactivé redevient non cliquable
  const idsEvenementsLies = imagesVisibles
    .map(img => lireLien(img.lien))
    .filter(l => l.type === 'evenement')
    .map(l => l.valeur)
  let evenementsOuverts = new Set<string>()
  if (idsEvenementsLies.length > 0) {
    const { data: evs } = await supabaseAdmin
      .from('evenements')
      .select('id')
      .in('id', idsEvenementsLies)
      .eq('statut', 'actif')
      .gte('date_fin', new Date().toISOString())
    evenementsOuverts = new Set((evs ?? []).map(e => e.id))
  }
  const langue = await getLangue()
  const carrouselImages = imagesVisibles.map(img => {
    const l = lireLien(img.lien)
    const lienValide = l.type !== 'evenement' || evenementsOuverts.has(l.valeur)
    // Image et texte du bouton dans la langue choisie (sinon la version française)
    const enAnglais = langue === 'en'
    const texteBouton = enAnglais && img.texte_bouton_en ? img.texte_bouton_en : img.texte_bouton
    return { id: img.id, url: enAnglais && img.url_en ? img.url_en : img.url, ordre: img.ordre, lien: lienValide ? img.lien : null, texte_bouton: lienValide ? texteBouton ?? null : null }
  })

  const t = await getT()
  const noms = compte?.prenom_2?.trim() ? `${compte.prenom_1} ${t.accueil.et} ${compte.prenom_2.trim()}` : (compte?.prenom_1 ?? '')

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={compte?.prenom_1 ?? ''} role={compte?.role ?? ''} />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: '#1A2535' }}>{t.accueil.bonjour(noms)}</h1>
          <p className="text-gray-500 mt-1">{t.accueil.bienvenue}</p>
        </div>
        <CarrouselAccueil photoLeader={photoLeader} images={carrouselImages ?? []} prenom={compte?.prenom_1 ?? ''} />
      </div>
    </div>
  )
}
