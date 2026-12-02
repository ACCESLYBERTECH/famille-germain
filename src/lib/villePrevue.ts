import type { SupabaseClient } from '@supabase/supabase-js'

// Ville prévue SUR PLACE : demandée seulement quand l'événement a 2 villes ou plus.
// C'est une prévision (grandeur des salles) : le billet reste valide dans toutes les villes.

/** Garde seulement les villes de cet événement, pour les personnes SUR PLACE. */
export async function villesPrevuesValides(
  supabase: SupabaseClient,
  evenementId: string,
  noms: string[],
  brut: unknown,
  modes: Record<string, string> | undefined,
): Promise<{ villes: Record<string, string>; demandee: boolean; manquantes: string[] }> {
  const { data } = await supabase.from('evenement_villes').select('id').eq('evenement_id', evenementId)
  const ids = new Set((data ?? []).map((v: { id: string }) => v.id))
  const demandee = ids.size >= 2
  const villes: Record<string, string> = {}
  const manquantes: string[] = []
  if (!demandee) return { villes, demandee, manquantes }
  const entree = brut && typeof brut === 'object' ? brut as Record<string, unknown> : {}
  for (const nom of noms) {
    if ((modes?.[nom] ?? 'sur_place') === 'virtuel') continue
    const id = entree[nom]
    if (typeof id === 'string' && ids.has(id)) villes[nom] = id
    else manquantes.push(nom)
  }
  return { villes, demandee, manquantes }
}
