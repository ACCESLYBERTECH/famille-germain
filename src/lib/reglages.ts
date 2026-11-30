import { createClient as createAdminClient } from '@supabase/supabase-js'

// Interrupteurs du site, ouverts ou fermés par l'admin (table « reglages »)
export const REGLAGE_CO_PCI = 'leaders_modifient_co_pci'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Lu côté serveur seulement. Absent ou erreur = fermé.
export async function lireReglage(cle: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('reglages').select('valeur').eq('cle', cle).maybeSingle()
  if (error || !data) return false
  return data.valeur === true
}
