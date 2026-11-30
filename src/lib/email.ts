import { Resend } from 'resend'
import BienvenuePCI from '@/emails/BienvenuePCI'
import ConfirmationBillet from '@/emails/ConfirmationBillet'
import NotificationAdmin from '@/emails/NotificationAdmin'
import ConfirmationRemboursement from '@/emails/ConfirmationRemboursement'
import PromoEvenement from '@/emails/PromoEvenement'
import RapportBanquets from '@/emails/RapportBanquets'
import RapportBillets from '@/emails/RapportBillets'
import ReinitialisationMotDePasse from '@/emails/ReinitialisationMotDePasse'
import MessageContact from '@/emails/MessageContact'
import { dict, type Langue } from '@/i18n'

const client = new Resend(process.env.RESEND_API_KEY)

// ---------------------------------------------------------------------------
// Relance automatique quand Resend répond « trop de demandes » (erreur 429).
// Resend accepte environ 10 demandes par seconde pour tout le compte : lors d'une
// pointe (ex. lancement en salle), un courriel peut être refusé quelques instants.
// On réessaie jusqu'à 4 fois (après ~1 s, 2 s, 4 s, 8 s) avant d'abandonner.
// On ne réessaie PAS les autres erreurs, pour ne jamais envoyer un courriel en double.
// ---------------------------------------------------------------------------
const ATTENTES_MS = [1000, 2000, 4000, 8000]

type ErreurResend = { name?: string; statusCode?: number | null } | null

function tropDeDemandes(erreur: ErreurResend) {
  return !!erreur && (erreur.name === 'rate_limit_exceeded' || erreur.statusCode === 429)
}

async function avecRelance<T extends { error: ErreurResend }>(appel: () => Promise<T>, quoi: string): Promise<T> {
  let resultat = await appel()
  for (const attente of ATTENTES_MS) {
    if (!tropDeDemandes(resultat.error)) return resultat
    await new Promise(r => setTimeout(r, attente + Math.floor(Math.random() * 500)))
    resultat = await appel()
  }
  if (tropDeDemandes(resultat.error)) console.error(`Resend : limite atteinte, courriel non envoyé (${quoi})`)
  return resultat
}

// Même utilisation que le client Resend, avec la relance en plus
const resend = {
  emails: {
    send: (...args: Parameters<typeof client.emails.send>) =>
      avecRelance(() => client.emails.send(...args), String((args[0] as { subject?: string }).subject ?? 'courriel')),
  },
  batch: {
    send: (...args: Parameters<typeof client.batch.send>) =>
      avecRelance(() => client.batch.send(...args), 'envoi groupé'),
  },
}
const FROM = process.env.FROM_EMAIL!
const ADMIN = process.env.ADMIN_EMAIL!
const APP_URL = process.env.NEXT_PUBLIC_APP_URL!

export async function envoyerBienvenuePCI(prenom: string, nom: string, email: string, langue: Langue = 'fr') {
  await resend.emails.send({
    from: FROM,
    to: email,
    subject: dict(langue).courriels.bienvenue.sujet,
    react: BienvenuePCI({ prenom, nom, langue }),
  })
}

export async function envoyerConfirmationBillet(params: {
  prenom: string
  nom: string
  email: string
  evenement: string
  ville: string
  date: string
  prix: string
  typeAchat?: 'billet' | 'banquet'
  factures?: { nomFichier: string; pdf: Buffer }[]
  langue?: Langue
}) {
  const factures = params.factures ?? []
  const langue = params.langue ?? 'fr'
  const tc = dict(langue).courriels.confirmation
  await resend.emails.send({
    from: FROM,
    to: params.email,
    subject: params.typeAchat === 'banquet'
      ? tc.sujetBanquet(params.evenement)
      : tc.sujetBillet(params.evenement),
    react: ConfirmationBillet({
      prenom: params.prenom,
      nom: params.nom,
      evenement: params.evenement,
      ville: params.ville,
      date: params.date,
      prix: params.prix,
      codeQR: '',
      typeAchat: params.typeAchat ?? 'billet',
      facturesJointes: factures.length,
      langue,
    }),
    ...(factures.length > 0 ? { attachments: factures.map(f => ({ filename: f.nomFichier, content: f.pdf })) } : {}),
  })
}

export async function envoyerNotificationAdminNouveauPCI(prenomPCI: string, nomPCI: string) {
  await resend.emails.send({
    from: FROM,
    to: ADMIN,
    subject: `Nouveau PCI à approuver – ${prenomPCI} ${nomPCI}`,
    react: NotificationAdmin({
      type: 'nouveau_pci',
      prenomPCI,
      nomPCI,
      lienDashboard: `${APP_URL}/admin/pci`,
    }),
  })
}

export async function envoyerNotificationAdminNouveauBillet(prenomPCI: string, nomPCI: string, evenement: string, ville: string) {
  await resend.emails.send({
    from: FROM,
    to: ADMIN,
    subject: `Nouveau billet acheté – ${prenomPCI} ${nomPCI}`,
    react: NotificationAdmin({
      type: 'nouveau_billet',
      prenomPCI,
      nomPCI,
      details: `Événement : ${evenement} – ${ville}`,
      lienDashboard: `${APP_URL}/admin/billets`,
    }),
  })
}

export async function envoyerConfirmationRemboursement(params: {
  prenom: string
  nom: string
  email: string
  evenement: string
  ville: string
  montant: string
  langue?: Langue
}) {
  const langue = params.langue ?? 'fr'
  await resend.emails.send({
    from: FROM,
    to: params.email,
    subject: dict(langue).courriels.remboursement.sujet(params.evenement),
    react: ConfirmationRemboursement({
      prenom: params.prenom,
      nom: params.nom,
      evenement: params.evenement,
      ville: params.ville,
      montant: params.montant,
      langue,
    }),
  })
}

// Version anglaise du contenu promo (chaque champ vide = la version française)
export interface ContenuPromoEn {
  sujet?: string | null
  nomEvenement?: string | null
  description?: string | null
  banquetNom?: string | null
  imageUrl?: string | null
}

export async function envoyerPromoEvenement(params: {
  destinataires: { prenom: string; email: string; langue?: string | null }[]
  sujet: string
  nomEvenement: string
  description: string
  dateDebut: string
  dateFin: string
  lieu: string
  villes: string[]
  acces: 'public' | 'leadership'
  aBillets: boolean
  aBanquet: boolean
  banquetNom: string | null
  banquetPrix: number | null
  paliers: { prix: number; date_fin: string; ordre: number }[]
  imageUrl?: string
  lienAchat: string
  en?: ContenuPromoEn
}) {
  const { destinataires, sujet, en, ...contenu } = params
  const ouFr = (valeurEn: string | null | undefined, valeurFr: string) => (valeurEn && valeurEn.trim() ? valeurEn : valeurFr)
  // Chaque PCI reçoit la promo dans la langue de son compte
  const versionPour = (langue: Langue) => langue === 'en'
    ? {
        sujet: ouFr(en?.sujet, sujet),
        contenu: {
          ...contenu,
          nomEvenement: ouFr(en?.nomEvenement, contenu.nomEvenement),
          description: ouFr(en?.description, contenu.description),
          banquetNom: contenu.banquetNom ? ouFr(en?.banquetNom, contenu.banquetNom) : contenu.banquetNom,
          imageUrl: en?.imageUrl || contenu.imageUrl,
        },
      }
    : { sujet, contenu }

  for (let i = 0; i < destinataires.length; i += 100) {
    const paquet = destinataires.slice(i, i + 100)
    await resend.batch.send(
      paquet.map(d => {
        const langue: Langue = d.langue === 'en' ? 'en' : 'fr'
        const v = versionPour(langue)
        return {
          from: FROM,
          to: d.email,
          subject: v.sujet,
          react: PromoEvenement({ prenom: d.prenom, appUrl: APP_URL, langue, ...v.contenu }),
        }
      })
    )
  }
}

// Rapport banquets en PDF (pièce jointe) — envoyé par l'admin depuis le Rapport banquets
export async function envoyerRapportBanquets(params: {
  email: string
  sousTitre: string
  pdf: Buffer
  nomFichier: string
}) {
  const { error } = await resend.emails.send({
    from: FROM,
    to: params.email,
    subject: `Rapport banquets — ${params.sousTitre || 'Yager Group – Famille Germain'}`,
    react: RapportBanquets({ sousTitre: params.sousTitre }),
    attachments: [{ filename: params.nomFichier, content: params.pdf }],
  })
  if (error) throw new Error(error.message)
}

// Rapport des ventes de billets envoyé par un leader (PDF joint) — la réponse revient au leader
export async function envoyerRapportBilletsLeader(params: {
  email: string
  leader: string
  courrielLeader: string | null
  evenement: string
  groupe: string | null   // null = tous les groupes
  langue: Langue          // langue du leader qui envoie (celle du rapport PDF)
  nombreBillets: number
  message: string
  pdf: Buffer
  nomFichier: string
}) {
  const tr = dict(params.langue).rapportBillets
  const { error } = await resend.emails.send({
    from: FROM,
    to: params.email,
    ...(params.courrielLeader ? { replyTo: params.courrielLeader } : {}),
    subject: tr.courrielSujet(params.evenement, params.groupe),
    react: RapportBillets({ langue: params.langue, leader: params.leader, courrielLeader: params.courrielLeader ?? '', evenement: params.evenement, groupe: params.groupe ?? tr.tousGroupes, nombreBillets: params.nombreBillets, message: params.message }),
    attachments: [{ filename: params.nomFichier, content: params.pdf }],
  })
  if (error) throw new Error(error.message)
}

// Mot de passe oublié — envoyé par le site (et non par Supabase)
export async function envoyerReinitialisationMotDePasse(params: { email: string; prenom: string; lien: string; langue?: Langue }) {
  const langue = params.langue ?? 'fr'
  const { error } = await resend.emails.send({
    from: FROM,
    to: params.email,
    subject: dict(langue).courriels.motDePasse.sujet,
    react: ReinitialisationMotDePasse({ prenom: params.prenom, lien: params.lien, langue }),
  })
  if (error) throw new Error(error.message)
}

// Page Contact : le message du PCI part à l'administrateur.
// « Répondre » dans la boîte de l'admin écrit directement au PCI (replyTo).
export async function envoyerMessageContact(params: {
  nomPCI: string
  courrielPCI: string
  numeroAmway: string | null
  role: string
  leader: string | null
  langue: string
  sujet: string
  message: string
}) {
  const { error } = await resend.emails.send({
    from: FROM,
    to: ADMIN,
    replyTo: params.courrielPCI,
    subject: `Contact – ${params.sujet} (${params.nomPCI})`,
    react: MessageContact({ ...params, lienPCI: `${APP_URL}/admin/pci` }),
  })
  if (error) throw new Error(error.message)
}
