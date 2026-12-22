import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import NonAccessibleDeveloppeur from '@/components/NonAccessibleDeveloppeur'
import GestionBillets from './GestionBillets'
import { toutesLesLignes } from '@/lib/paquets'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function AdminBilletsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  const { data: compte } = await supabase
    .from('comptes')
    .select('*')
    .eq('id', user.id)
    .single()

  if (compte?.role === 'developpeur') return <NonAccessibleDeveloppeur prenom={compte.prenom_1 ?? ''} titre="Gestion des billets" />
  if (compte?.role !== 'admin') redirect('/')

  // Par paquets de 1000 : il y aura vite plus de 1000 billets
  const { data: billets } = await toutesLesLignes(() => supabaseAdmin
    .from('billets')
    .select('*, evenements(nom, date_debut, a_banquet, villes:evenement_villes(id, nom_ville, ordre)), ville_prevue:evenement_villes!billets_ville_prevue_id_fkey(nom_ville), comptes!billets_compte_id_fkey(prenom_1, nom_1, courriel, numero_amway, leader_id, groupe), mode_participation')
    .order('created_at', { ascending: false })
    .order('id'))

  const { data: evenements } = await supabaseAdmin
    .from('evenements')
    .select('id, nom, a_billets')
    .eq('statut', 'actif')
    .order('date_debut', { ascending: true })

  const { data: pcis } = await toutesLesLignes(() => supabaseAdmin
    .from('comptes')
    .select('id, prenom_1, nom_1, prenom_2, nom_2, courriel, role, numero_amway, ville')
    // Un billet peut être offert à un PCI ou à un leader
    .in('role', ['pci', 'leader'])
    .eq('statut', 'actif')
    .order('nom_1', { ascending: true })
    .order('id'))

  const { data: leaders } = await supabaseAdmin
    .from('comptes')
    .select('id, prenom_1, nom_1')
    .eq('role', 'leader')
    .in('statut', ['actif', 'inactif'])
    .order('nom_1', { ascending: true })

  // Charger tous les banquets achetés
  const { data: banquetsAchetes } = await toutesLesLignes(() => supabaseAdmin
    .from('billets_banquets')
    .select('id, billet_id, banquet_id, nom_pci')
    .neq('statut', 'rembourse')
    .order('id'))

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={compte?.prenom_1 ?? ''} role={compte?.role ?? ''} />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6" style={{ color: '#1A2535' }}>Gestion des billets</h1>
        <GestionBillets
          billets={billets ?? []}
          evenements={evenements ?? []}
          pcis={pcis ?? []}
          leaders={leaders ?? []}
          banquetsAchetes={banquetsAchetes ?? []}
        />
      </div>
    </div>
  )
}
