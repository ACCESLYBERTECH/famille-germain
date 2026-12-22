// ============================================================
// Création des billets / banquets après un paiement Stripe réussi
// ============================================================
// Appelé à DEUX endroits, avec la même logique :
// 1. la page de confirmation (quand l'acheteur revient sur le site après avoir payé)
// 2. le webhook Stripe (même si l'acheteur a perdu le réseau ou fermé son téléphone)
// Le premier arrivé crée les billets ; l'autre ne fait rien.
// Anti-doublon garanti par la base (sql/anti-doublon-paiements.sql) :
//   un seul billet par (paiement Stripe + nom), un seul banquet par paiement Stripe.
// Le courriel de confirmation part UNE seule fois : celui qui a créé le billet
// de la première personne de l'achat l'envoie.
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type Stripe from 'stripe'
import { envoyerConfirmationBillet } from '@/lib/email'
import { genererFacture } from '@/lib/facturePDF'
import { villesPrevuesValides } from '@/lib/villePrevue'
import { texteLangue } from '@/i18n'
import { dateLongue } from '@/i18n/format'
import type { Langue } from '@/i18n/types'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const DOUBLON = '23505' // code PostgreSQL : la ligne existe déjà (index unique)

function lireJSON<T>(texte: string | undefined, defaut: T): T {
  if (!texte) return defaut
  try { return JSON.parse(texte) as T } catch { return defaut }
}

function langueDe(valeur: unknown, defaut: Langue): Langue {
  return valeur === 'en' || valeur === 'fr' ? valeur : defaut
}

// ------------------------------------------------------------
// Billets d'un événement (compte Stripe Billets)
// ------------------------------------------------------------
export async function creerBilletsDuPaiement(intent: Stripe.PaymentIntent, options: { langue?: Langue } = {}) {
  const meta = intent.metadata ?? {}
  const evenementId = meta.evenement_id
  const compteId = meta.compte_id
  if (intent.status !== 'succeeded' || !evenementId || !compteId) {
    return { ok: false as const, noms: [] as string[], modes: {} as Record<string, string>, villesPrevues: {} as Record<string, string> }
  }

  const noms = String(meta.nom_pci ?? '').split(' & ').map(n => n.trim()).filter(Boolean)
  const modes = lireJSON<Record<string, string>>(meta.modes_participation, {})
  const quantite = noms.length || 1
  const prixBase = parseFloat(meta.prix_base ?? '0')
  const tps = parseFloat(meta.tps ?? '0')
  const tvq = parseFloat(meta.tvq ?? '0')
  const fraisStripe = parseFloat(meta.frais_stripe ?? '0')
  const prixTotal = parseFloat(meta.prix_total ?? '0')
  const parBillet = (n: number) => Math.round((n / quantite) * 100) / 100

  const [{ data: compte }, { data: evenement }] = await Promise.all([
    supabaseAdmin.from('comptes').select('prenom_1, nom_1, courriel, leader_id, langue').eq('id', compteId).single(),
    supabaseAdmin.from('evenements').select('nom, nom_en, date_debut').eq('id', evenementId).single(),
  ])
  const langue = options.langue ?? langueDe(compte?.langue, 'fr')

  // Ville prévue SUR PLACE (revalidée)
  const { villes: villesPrevues } = await villesPrevuesValides(supabaseAdmin, evenementId, noms, lireJSON(meta.villes_prevues, {}), modes)

  // Créer chaque billet ; un doublon (déjà créé par l'autre côté) est simplement ignoré
  let idPremierBillet: string | null = null
  for (const [i, nom] of noms.entries()) {
    const { data, error } = await supabaseAdmin.from('billets').insert({
      evenement_id: evenementId,
      compte_id: compteId,
      nom_pci: nom,
      leader_id: compte?.leader_id ?? null,
      est_sans_frais: false,
      prix_paye: prixBase,
      tps: parBillet(tps),
      tvq: parBillet(tvq),
      frais_stripe: parBillet(fraisStripe),
      prix_total: parBillet(prixTotal),
      allergies: meta.allergies || null,
      mode_participation: modes[nom] ?? 'sur_place',
      ville_prevue_id: villesPrevues[nom] ?? null,
      stripe_payment_intent_id: intent.id,
      qr_code_token: crypto.randomUUID(),
      statut: 'vendu',
    }).select('id').single()
    if (error && error.code !== DOUBLON) console.error(`Billet non créé (${intent.id}, ${nom}) :`, error)
    if (i === 0 && data?.id) idPremierBillet = data.id
  }

  // Courriel + facture : seulement par celui qui a créé le billet de la première personne
  if (idPremierBillet && compte?.courriel && evenement) {
    const factures: { nomFichier: string; pdf: Buffer }[] = []
    try {
      const f = await genererFacture('billet', idPremierBillet, compteId, langue)
      if (!('erreur' in f)) factures.push({ nomFichier: f.nomFichier, pdf: f.pdf })
    } catch (e) {
      console.error('Facture PDF non jointe:', e)
    }
    try {
      await envoyerConfirmationBillet({
        factures,
        prenom: compte.prenom_1,
        nom: compte.nom_1,
        email: compte.courriel,
        evenement: texteLangue(langue, evenement.nom, evenement.nom_en),
        ville: '',
        date: dateLongue(evenement.date_debut.split('T')[0], langue),
        prix: prixTotal.toFixed(2),
        langue,
      })
    } catch (e) {
      console.error('Courriel de confirmation non envoyé:', e)
    }
    // Même avis qu'avant à l'admin (route existante)
    await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/emails/notification-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'nouveau_billet', prenomPCI: compte.prenom_1, nomPCI: compte.nom_1, evenement: evenement.nom, ville: '' }),
    }).catch(() => {})
  }

  return { ok: true as const, noms, modes, villesPrevues }
}

// ------------------------------------------------------------
// Banquet acheté séparément (compte Stripe Banquet)
// ------------------------------------------------------------
export async function creerBanquetDuPaiement(intent: Stripe.PaymentIntent, options: { langue?: Langue } = {}) {
  const meta = intent.metadata ?? {}
  const banquetId = meta.banquet_id
  const billetId = meta.billet_id
  const compteId = meta.compte_id
  if (intent.status !== 'succeeded' || !banquetId || !billetId || !compteId) return { ok: false as const }

  const prixTotal = parseFloat(meta.prix_total ?? '0')
  const { data: billet } = await supabaseAdmin.from('billets').select('nom_pci').eq('id', billetId).single()

  const { data: banquetCree, error } = await supabaseAdmin.from('billets_banquets').insert({
    billet_id: billetId,
    banquet_id: banquetId,
    compte_id: compteId,
    nom_pci: billet?.nom_pci ?? meta.nom_pci ?? '',
    prix_paye: parseFloat(meta.prix_base ?? '0'),
    tps: parseFloat(meta.tps ?? '0'),
    tvq: parseFloat(meta.tvq ?? '0'),
    frais_stripe: parseFloat(meta.frais_stripe ?? '0'),
    prix_total: prixTotal,
    allergies: meta.allergies || null,
    stripe_payment_intent_id: intent.id,
    qr_code_token: crypto.randomUUID(),
    statut: 'vendu',
  }).select('id').single()
  if (error && error.code !== DOUBLON) console.error(`Banquet non créé (${intent.id}) :`, error)

  // Courriel avec la facture : seulement par celui qui a créé le banquet
  if (banquetCree?.id) {
    const [{ data: compte }, { data: banquet }] = await Promise.all([
      supabaseAdmin.from('comptes').select('prenom_1, nom_1, courriel, langue').eq('id', compteId).single(),
      supabaseAdmin.from('banquets').select('nom, nom_en, evenement:evenements(nom, nom_en, date_debut)').eq('id', banquetId).single(),
    ])
    const langue = options.langue ?? langueDe(compte?.langue, 'fr')
    type Ev = { nom: string | null; nom_en: string | null; date_debut: string | null }
    const brut = (banquet as { evenement?: Ev | Ev[] } | null)?.evenement
    const ev: Ev | undefined = Array.isArray(brut) ? brut[0] : brut
    if (compte?.courriel) {
      try {
        const f = await genererFacture('banquet', banquetCree.id, compteId, langue)
        await envoyerConfirmationBillet({
          prenom: compte.prenom_1,
          nom: compte.nom_1,
          email: compte.courriel,
          evenement: `${texteLangue(langue, banquet?.nom, banquet?.nom_en) || 'Banquet'} — ${texteLangue(langue, ev?.nom, ev?.nom_en)}`,
          ville: '',
          date: ev?.date_debut ? dateLongue(ev.date_debut.split('T')[0], langue) : '',
          langue,
          prix: prixTotal.toFixed(2),
          typeAchat: 'banquet',
          factures: 'erreur' in f ? [] : [{ nomFichier: f.nomFichier, pdf: f.pdf }],
        })
      } catch (e) {
        console.error('Courriel confirmation banquet:', e)
      }
    }
  }
  return { ok: true as const }
}
