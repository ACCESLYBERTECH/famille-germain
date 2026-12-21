import { lireReglage, REGLAGE_PLATEFORME } from '@/lib/reglages'
import ConnexionClient from './ConnexionClient'

// Lu à chaque visite : l'interrupteur « Ouvrir la plateforme » du tableau de bord admin agit tout de suite
export const dynamic = 'force-dynamic'

export default async function Page() {
  const enConstruction = !(await lireReglage(REGLAGE_PLATEFORME))
  return <ConnexionClient enConstruction={enConstruction} />
}
