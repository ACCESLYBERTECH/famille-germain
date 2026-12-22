import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { estAdminOuDeveloppeur } from '@/lib/acces'
import GestionPCI from './GestionPCI'
import InterrupteurCoPci from './InterrupteurCoPci'
import { lireReglage, REGLAGE_CO_PCI } from '@/lib/reglages'
import { toutesLesLignes } from '@/lib/paquets'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function AdminPCIPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  const { data: compte } = await supabase
    .from('comptes')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!estAdminOuDeveloppeur(compte?.role)) redirect('/')

  const { data: pciEnAttente } = await toutesLesLignes(() => supabaseAdmin
    .from('comptes')
    .select('*')
    .eq('statut', 'en_attente')
    .neq('role', 'portier')
    .order('created_at', { ascending: true })
    .order('id'))

  const { data: pciActifs } = await toutesLesLignes(() => supabaseAdmin
    .from('comptes')
    .select('*')
    .eq('statut', 'actif')
    .neq('role', 'portier')
    .order('created_at', { ascending: false })
    .order('id'))

  const { data: pciInactifs } = await toutesLesLignes(() => supabaseAdmin
    .from('comptes')
    .select('*')
    .eq('statut', 'inactif')
    .neq('role', 'portier')
    .order('nom_1', { ascending: true })
    .order('id'))

  // Demandes refusées : la personne ne peut ni se connecter ni se réinscrire tant qu'elles existent
  const { data: pciRefuses } = await toutesLesLignes(() => supabaseAdmin
    .from('comptes')
    .select('*')
    .eq('statut', 'refuse')
    .neq('role', 'portier')
    .order('created_at', { ascending: false })
    .order('id'))

  // Leaders actifs et inactifs (pour afficher le nom du leader de chaque PCI)
  const { data: leaders } = await supabaseAdmin
    .from('comptes')
    .select('id, prenom_1, nom_1, statut')
    .eq('role', 'leader')
    .in('statut', ['actif', 'inactif'])
    .order('nom_1', { ascending: true })

  const coPciOuvert = await lireReglage(REGLAGE_CO_PCI)

  // Noms pour la trace « Co-PCI modifié par … »
  const tous = [...(pciEnAttente ?? []), ...(pciActifs ?? []), ...(pciInactifs ?? [])]
  const nomsComptes: Record<string, string> = {}
  tous.forEach((c: any) => { nomsComptes[c.id] = `${c.prenom_1 ?? ''} ${c.nom_1 ?? ''}`.trim() })

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={compte?.prenom_1 ?? ''} role={compte?.role ?? ''} />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6" style={{ color: '#1A2535' }}>Gestion des PCI</h1>
        <InterrupteurCoPci initial={coPciOuvert} peutChanger={compte?.role === 'admin'} />
        <GestionPCI
          pciEnAttente={pciEnAttente ?? []}
          pciActifs={pciActifs ?? []}
          pciInactifs={pciInactifs ?? []}
          pciRefuses={pciRefuses ?? []}
          leaders={leaders ?? []}
          roleUtilisateur={compte?.role ?? ''}
          nomsComptes={nomsComptes}
        />
      </div>
    </div>
  )
}
