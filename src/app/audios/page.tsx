import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { aAccesAudios, DUREE_LIEN_AUDIO_SECONDES } from '@/lib/audios'
import AudiosClient from './AudiosClient'
import { getLangue } from '@/i18n/serveur'
import { dict, texteLangue } from '@/i18n'
import { dateLongue } from '@/i18n/format'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Page Audios : nouveaux PCI pendant leur période sans frais (écoute seulement)
export default async function AudiosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: compte } = await supabase
    .from('comptes')
    .select('*')
    .eq('id', user.id)
    .single()

  const langue = await getLangue()
  const t = dict(langue).audios

  if (!aAccesAudios(compte)) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
        <Navbar prenom={compte?.prenom_1 ?? ''} role={compte?.role ?? ''} />
        <div className="max-w-2xl mx-auto pt-20 px-4 text-center">
          <div className="bg-white rounded-2xl shadow p-8">
            <p className="text-4xl mb-3">🎧</p>
            <p className="text-lg font-medium mb-2" style={{ color: '#1A2535' }}>{t.plusAccessible}</p>
            <p className="text-sm" style={{ color: '#666666' }}>{t.reserves}</p>
          </div>
        </div>
      </div>
    )
  }

  const { data: categories } = await supabaseAdmin
    .from('audio_categories')
    .select('*')
    .order('ordre', { ascending: true })

  const { data: audios } = await supabaseAdmin
    .from('audios')
    .select('*')
    .eq('actif', true)
    .order('ordre', { ascending: true })

  // Liens d'écoute temporaires (le fichier n'a jamais d'adresse publique)
  const chemins = (audios ?? []).map(a => a.chemin)
  const { data: liens } = chemins.length > 0
    ? await supabaseAdmin.storage.from('audios').createSignedUrls(chemins, DUREE_LIEN_AUDIO_SECONDES)
    : { data: [] as { path: string | null; signedUrl: string }[] }

  const audiosAvecLien = (audios ?? []).map(a => ({
    id: a.id,
    categorie_id: a.categorie_id,
    titre: texteLangue(langue, a.titre, a.titre_en),
    description: texteLangue(langue, a.description, a.description_en) || null,
    url: (liens ?? []).find(l => l.path === a.chemin)?.signedUrl ?? '',
  })).filter(a => a.url)

  const finPeriode = compte?.periode_sf_fin
    ? dateLongue(String(compte.periode_sf_fin).split('T')[0], langue, false)
    : null

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={compte?.prenom_1 ?? ''} role={compte?.role ?? ''} />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-1" style={{ color: '#1A2535' }}>{t.titre}</h1>
        <p className="text-sm mb-6" style={{ color: '#666666' }}>
          {t.sousTitre}{finPeriode && (compte?.role === 'pci' || compte?.role === 'leader') ? t.jusquau(finPeriode) : ''}.
        </p>
        <AudiosClient categories={(categories ?? []).map((c: any) => ({ id: c.id, nom: texteLangue(langue, c.nom, c.nom_en), ordre: c.ordre }))} audios={audiosAvecLien} />
      </div>
    </div>
  )
}
