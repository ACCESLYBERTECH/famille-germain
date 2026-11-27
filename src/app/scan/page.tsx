import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import ScanInterface from './ScanInterface'
import { peutScanner, estAdminOuDeveloppeur } from '@/lib/acces'
import { getLangue } from '@/i18n/serveur'
import { dict, texteLangue } from '@/i18n'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function ScanPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  const { data: compte } = await supabase
    .from('comptes')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!compte || !peutScanner(compte.role)) redirect('/')
  const langue = await getLangue()
  const ts = dict(langue).scan

  let evenement = null
  let ville = null

  if (compte.role === 'portier') {
    const { data: portier } = await supabaseAdmin
      .from('portiers_comptes')
      .select('*, evenement:evenements(*), ville:evenement_villes(*)')
      .eq('compte_id', user.id)
      .single()

    if (!portier || !portier.actif) {
      return (
        <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
          <Navbar prenom={compte.prenom_1} role={compte.role} />
          <div className="max-w-md mx-auto pt-20 px-4 text-center">
            <div className="bg-white rounded-2xl shadow p-8">
              <p className="font-medium" style={{ color: '#1A2535' }}>{ts.compteDesactive}</p>
              <p className="text-sm mt-2" style={{ color: '#666666' }}>{ts.contactezAdmin}</p>
            </div>
          </div>
        </div>
      )
    }
    evenement = portier.evenement
    ville = portier.ville
  }

  let evenements = null
  if (estAdminOuDeveloppeur(compte.role)) {
    const { data } = await supabaseAdmin
      .from('evenements')
      .select('*, villes:evenement_villes(*)')
      .eq('statut', 'actif')
    evenements = data
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={compte.prenom_1} role={compte.role} />
      <div className="max-w-md mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-2" style={{ color: '#1A2535' }}>{ts.titre}</h1>
        {evenement && (
          <p className="text-sm mb-6" style={{ color: '#666666' }}>
            {texteLangue(langue, evenement.nom, evenement.nom_en)}{ville ? ' · ' + ville.nom_ville : ''}
          </p>
        )}
        <ScanInterface
          compte={compte}
          evenement={evenement}
          ville={ville}
          evenements={evenements}
        />
      </div>
    </div>
  )
}