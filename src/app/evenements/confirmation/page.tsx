import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import Stripe from 'stripe'
import { formaterAllergies } from '@/lib/allergies'
import { creerBilletsDuPaiement } from '@/lib/billetsStripe'
import { getLangue } from '@/i18n/serveur'
import { dict, texteLangue } from '@/i18n'
import { dateLongue, formatArgent } from '@/i18n/format'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

interface Props {
  searchParams: Promise<{
    evenement_id?: string
    nom_pci?: string
    noms?: string
    payment_intent?: string
    modes?: string
  }>
}

export default async function ConfirmationPage({ searchParams }: Props) {
  const { evenement_id, nom_pci, noms, payment_intent, modes } = await searchParams

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')
  if (!evenement_id || !payment_intent) redirect('/evenements')

  const { data: compte } = await supabase
    .from('comptes')
    .select('*')
    .eq('id', user.id)
    .single()

  const intent = await stripe.paymentIntents.retrieve(payment_intent)
  if (intent.status !== 'succeeded') redirect('/evenements')

  const { data: evenement } = await supabase
    .from('evenements')
    .select('*, villes:evenement_villes(id, nom_ville)')
    .eq('id', evenement_id)
    .single()

  const meta = intent.metadata ?? {}
  // Le paiement doit appartenir à la personne connectée
  if (meta.compte_id && meta.compte_id !== user.id) redirect('/evenements')
  const prixBase = parseFloat(meta.prix_base ?? '0')
  const tpsMeta = parseFloat(meta.tps ?? '0')
  const tvqMeta = parseFloat(meta.tvq ?? '0')
  const fraisStripeMeta = parseFloat(meta.frais_stripe ?? '0')
  const prixTotalMeta = parseFloat(meta.prix_total ?? '0')
  const allergiesMeta = meta.allergies || null

  // Création des billets (même logique que le webhook Stripe ; le premier arrivé les crée, sans doublon)
  const resultat = await creerBilletsDuPaiement(intent, { langue: await getLangue() })

  // Affichage : noms et modes du paiement, sinon ceux de l'adresse
  let modesParticipation: Record<string, string> = resultat.modes
  if (Object.keys(modesParticipation).length === 0 && modes) {
    try { modesParticipation = JSON.parse(decodeURIComponent(modes)) } catch { modesParticipation = {} }
  }
  let nomsListe: string[] = resultat.noms
  if (nomsListe.length === 0 && noms) {
    try { nomsListe = JSON.parse(decodeURIComponent(noms)) } catch { nomsListe = [] }
  }
  if (nomsListe.length === 0 && nom_pci) {
    nomsListe = [decodeURIComponent(nom_pci)]
  }
  const villesPrevues = resultat.villesPrevues
  const nomVille = (nom: string) => (evenement?.villes ?? []).find((v: { id: string }) => v.id === villesPrevues[nom])?.nom_ville ?? ''
  const quantite = nomsListe.length || 1

  const sousTotalAffiche = prixBase * quantite
  const totalAffiche = prixTotalMeta || intent.amount / 100

  const langue = await getLangue()
  const t = dict(langue)
  const tc = t.confirmation
  const ta = t.achat
  const argent = (n: number) => formatArgent(n, langue)

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={compte?.prenom_1 ?? ''} role={compte?.role ?? ''} />
      <div className="max-w-xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">

          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#4CAF7D' }}>
            <span className="text-white text-3xl">✓</span>
          </div>

          <h1 className="text-2xl font-bold mb-2" style={{ color: '#1A2535' }}>{tc.paiementConfirme}</h1>
          <p className="text-sm mb-6" style={{ color: '#666666' }}>
            {tc.billetsCrees(nomsListe.length)}
          </p>

          <div className="rounded-lg p-4 mb-4 text-left space-y-2" style={{ backgroundColor: '#F5F3EE' }}>
            <p className="font-bold" style={{ color: '#1A2535' }}>{texteLangue(langue, evenement?.nom, evenement?.nom_en)}</p>
            <p className="text-sm" style={{ color: '#666666' }}>
              {evenement && dateLongue(evenement.date_debut.split('T')[0], langue)}
            </p>
            {nomsListe.map(nom => (
              <div key={nom} className="flex items-center justify-between">
                <p className="text-sm" style={{ color: '#666666' }}>{tc.billetPour} <strong>{nom}</strong></p>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: modesParticipation[nom] === 'virtuel' ? '#E3F2FD' : '#E8F5E9', color: modesParticipation[nom] === 'virtuel' ? '#2E86C1' : '#4CAF7D' }}>
                  {modesParticipation[nom] === 'virtuel' ? ta.virtuel : ta.surPlace}{modesParticipation[nom] !== 'virtuel' && nomVille(nom) ? ` · ${nomVille(nom)}` : ''}
                </span>
              </div>
            ))}
            {allergiesMeta && (
              <p className="text-xs mt-1" style={{ color: '#C9A84C' }}>
                {tc.allergies} {formaterAllergies(allergiesMeta, undefined, langue)}
              </p>
            )}
          </div>

          <div className="rounded-lg p-4 mb-6 text-left space-y-2 text-sm" style={{ backgroundColor: '#F5F3EE' }}>
            <p className="font-bold mb-2" style={{ color: '#1A2535' }}>{tc.detailPaiement}</p>
            <div className="flex justify-between" style={{ color: '#666666' }}>
              <span>{ta.sousTotalBillets(quantite, argent(prixBase))}</span>
              <span>{argent(sousTotalAffiche)}</span>
            </div>
            <div className="flex justify-between" style={{ color: '#666666' }}>
              <span>{ta.tps}</span>
              <span>{argent(tpsMeta)}</span>
            </div>
            <div className="flex justify-between" style={{ color: '#666666' }}>
              <span>{ta.tvq}</span>
              <span>{argent(tvqMeta)}</span>
            </div>
            <div className="flex justify-between" style={{ color: '#666666' }}>
              <span>{ta.fraisTraitement}</span>
              <span>{argent(fraisStripeMeta)}</span>
            </div>
            <div className="flex justify-between font-bold border-t pt-2" style={{ borderColor: '#C9A84C', color: '#1A2535' }}>
              <span>{ta.totalPaye}</span>
              <span>{argent(totalAffiche)}</span>
            </div>
          </div>

          <a href="/evenements/mes-billets" className="block w-full py-3 rounded-lg text-white font-medium text-sm text-center" style={{ backgroundColor: '#C9A84C' }}>
            {ta.voirMesBillets}
          </a>

        </div>
      </div>
    </div>
  )
}
