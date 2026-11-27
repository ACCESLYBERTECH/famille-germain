import Navbar from '@/components/Navbar'
import { getT } from '@/i18n/serveur'

// Message affiché quand le compte n'est pas actif (en attente, inactif ou refusé)
export default async function CompteNonActif({ prenom, role, statut }: { prenom: string; role: string; statut: string | null | undefined }) {
  const dico = await getT()
  const t = dico.compteNonActif
  const tc = dico.commun
  let titre = t.attenteTitre
  let message = t.attenteTexte
  let montrerMesBillets = false

  if (statut === 'inactif') {
    titre = t.inactifTitre
    message = t.inactifTexte
    montrerMesBillets = true
  } else if (statut === 'refuse') {
    titre = t.refuseTitre
    message = t.refuseTexte
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={prenom} role={role} />
      <div className="max-w-2xl mx-auto pt-20 px-4 text-center">
        <div className="bg-white rounded-2xl shadow p-8">
          <p className="text-lg font-medium mb-2" style={{ color: '#1A2535' }}>{titre}</p>
          <p className="text-sm" style={{ color: '#666666' }}>{message}</p>
          {montrerMesBillets && (
            <a href="/evenements/mes-billets" className="inline-block mt-6 px-6 py-2.5 rounded-lg font-medium text-sm" style={{ backgroundColor: '#C9A84C', color: '#1A2535' }}>{tc.mesBillets}</a>
          )}
        </div>
      </div>
    </div>
  )
}
