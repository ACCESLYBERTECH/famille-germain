// ============================================================
// Lire de grandes quantités de lignes dans Supabase
// ============================================================
// Supabase ne renvoie jamais plus de « Max rows » lignes par demande (1000 par défaut).
// - toutesLesLignes : relit 1000 lignes à la fois jusqu'à la dernière.
// - parLots         : découpe une longue liste d'identifiants (filtre .in) en paquets de 300,
//                     sinon l'adresse de la demande devient trop longue et échoue.
// - idsDuGroupe     : tous les membres sous un leader (get_groupe_ids), sans limite.
// Toujours trier sur une colonne unique (ex. 'id') en dernier : sinon des lignes
// peuvent être sautées ou doublées d'un paquet à l'autre.

const TAILLE_PAGE = 1000
const TAILLE_LOT = 300

type Resultat = { data: any[] | null; error: any }

/** `construire()` doit créer une NOUVELLE requête à chaque appel (on y ajoute .range). */
export async function toutesLesLignes<T = any>(construire: () => any): Promise<{ data: T[]; error: any }> {
  const toutes: T[] = []
  for (let debut = 0; ; debut += TAILLE_PAGE) {
    const { data, error } = (await construire().range(debut, debut + TAILLE_PAGE - 1)) as Resultat
    if (error) return { data: toutes, error }
    toutes.push(...((data ?? []) as T[]))
    if (!data || data.length < TAILLE_PAGE) break
  }
  return { data: toutes, error: null }
}

/** Requête avec un .in() sur une longue liste : `construire(lot)` reçoit au plus 300 identifiants. */
export async function parLots<T = any>(ids: string[], construire: (lot: string[]) => any): Promise<{ data: T[]; error: any }> {
  const toutes: T[] = []
  for (let i = 0; i < ids.length; i += TAILLE_LOT) {
    const lot = ids.slice(i, i + TAILLE_LOT)
    const { data, error } = await toutesLesLignes<T>(() => construire(lot))
    if (error) return { data: toutes, error }
    toutes.push(...data)
  }
  return { data: toutes, error: null }
}

/** Tous les comptes sous ce leader (sans le leader lui-même), sans limite de 1000. */
export async function idsDuGroupe(supabaseAdmin: any, leaderId: string): Promise<string[]> {
  const { data } = await toutesLesLignes<{ compte_id: string }>(() =>
    supabaseAdmin.rpc('get_groupe_ids', { leader_uuid: leaderId }).order('compte_id'))
  return data.map(r => r.compte_id)
}
