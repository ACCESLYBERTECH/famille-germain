import { dict, type Langue } from '@/i18n'

// Choix offerts à l'achat — la VALEUR enregistrée reste en français (rapports admin, cuisine)
export const OPTIONS_ALLERGIES = [
  '🥜 Noix et arachides',
  '🌾 Gluten (céréales)',
  '🥛 Lactose (produits laitiers)',
  '🥚 Œufs',
  '🐟 Poisson',
  '🦐 Crustacés et fruits de mer',
  '🌿 Végétarien',
  '🌱 Végétalien (vegan)',
]

// Libellé affiché d'une allergie enregistrée (« Autre: … » devient « Other: … » en anglais)
export function libelleAllergie(valeur: string, langue: Langue): string {
  const t = dict(langue).allergies
  if (valeur.startsWith('Autre: ')) return `${t.autre}: ${valeur.slice(7)}`
  return t.libelles[valeur] ?? valeur
}

// Formatage des allergies alimentaires
//
// Deux formats existent dans la base :
//  - Achat du banquet (sans frais) : ["Gluten", "Lactose"]
//  - Achat de billets payants      : { "Claude": ["Gluten"], "Véronique": ["Noix/arachides"] }
//    (le même objet est copié dans chaque billet de l'achat)
//
// nomPci : si fourni, on affiche seulement les allergies de cette personne
// langue : les valeurs sont enregistrées en français ; on traduit seulement l'affichage (rapports admin : français)
export function formaterAllergies(brut: string | null | undefined, nomPci?: string, langue: Langue = 'fr'): string {
  const t = dict(langue).allergies
  const aucune = t.aucune
  const lib = (v: string) => libelleAllergie(v, langue)
  if (!brut || !brut.trim()) return aucune

  let donnees: unknown
  try {
    donnees = JSON.parse(brut)
  } catch {
    return brut
  }

  if (Array.isArray(donnees)) {
    return donnees.length > 0 ? donnees.map(lib).join(', ') : aucune
  }

  if (donnees && typeof donnees === 'object') {
    const parPersonne = donnees as Record<string, string[]>
    if (nomPci) {
      const liste = parPersonne[nomPci]
      return Array.isArray(liste) && liste.length > 0 ? liste.map(lib).join(', ') : aucune
    }
    const morceaux = Object.entries(parPersonne)
      .filter(([, liste]) => Array.isArray(liste) && liste.length > 0)
      .map(([nom, liste]) => `${nom}${langue === 'en' ? ':' : ' :'} ${liste.map(lib).join(', ')}`)
    return morceaux.length > 0 ? morceaux.join(' · ') : aucune
  }

  return aucune
}
