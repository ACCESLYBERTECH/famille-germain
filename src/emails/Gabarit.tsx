import { Body, Container, Head, Html, Preview, Section, Img, Row, Column, Text, Hr, Button, Link } from '@react-email/components'
import * as React from 'react'
import type { Langue } from '@/i18n/types'

// Gabarit commun de tous les courriels du site : logos, couleurs de la marque, espacement aéré

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://famille-germain.vercel.app'

// Textes fixes du gabarit, dans les deux langues
const TEXTES = {
  fr: {
    membre: 'Membre du Yager Group',
    altGermain: 'La Famille Germain',
    signature: 'Yager Group – Famille Germain',
    reponseLeader: 'Pour toute question, répondez simplement à ce courriel : votre réponse ira directement à votre leader.',
    automatique: 'Ce courriel vous est envoyé automatiquement, merci de ne pas y répondre.',
    contact: 'Pour toute question : page Contact du site.',
  },
  en: {
    membre: 'Member of the Yager Group',
    altGermain: 'Germain Family',
    signature: 'Yager Group – Germain Family',
    reponseLeader: 'For any question, simply reply to this email: your reply will go directly to your leader.',
    automatique: 'This email is sent automatically, please do not reply.',
    contact: 'For any question: Contact page of the site.',
  },
}

interface GabaritProps {
  apercu: string          // texte affiché dans la boîte de réception, sous le sujet
  titre?: string           // facultatif : un courriel peut afficher son propre titre
  banniere?: { src: string; alt: string }  // image pleine largeur sous l'en-tête (ex. affiche d'un événement)
  reponseLeader?: boolean  // vrai : on peut répondre au courriel (il part au leader) — pas de « ne pas répondre »
  piedReponse?: string     // texte du pied remplaçant « ne pas répondre » (ex. courriel Contact : la réponse va au PCI)
  langue?: Langue          // langue du destinataire (français par défaut)
  children: React.ReactNode
}

export default function Gabarit({ apercu, titre, banniere, reponseLeader = false, piedReponse, langue = 'fr', children }: GabaritProps) {
  const tx = TEXTES[langue] ?? TEXTES.fr
  return (
    <Html lang={langue}>
      <Head />
      <Preview>{apercu}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>

          {/* En-tête : côte à côte — Yager Group en premier et plus gros | Famille Germain « Membre du Yager Group » */}
          <Section style={styles.entete}>
            <Row>
              <Column align="right" style={{ width: '50%', paddingRight: '18px', verticalAlign: 'middle' }}>
                <Img src={`${APP_URL}/logo-yager.png`} alt="Yager Group" height={50} style={styles.logoDroite} />
              </Column>
              <Column align="left" style={{ width: '50%', paddingLeft: '18px', borderLeft: '1px solid rgba(201,168,76,0.55)', verticalAlign: 'middle' }}>
                <Img src={`${APP_URL}/logo-germain.png`} alt={tx.altGermain} height={32} style={styles.logoGauche} />
                <Text style={styles.membre}>{tx.membre}</Text>
              </Column>
            </Row>
          </Section>
          <Section style={styles.filetOr} />
          {banniere && <Img src={banniere.src} alt={banniere.alt} width={600} style={styles.banniere} />}

          {/* Contenu */}
          <Section style={styles.contenu}>
            {titre && <Text style={styles.titre}>{titre}</Text>}
            {children}
          </Section>

          {/* Pied de page */}
          <Section style={styles.pied}>
            <Text style={styles.piedTexte}>
              <strong style={{ color: '#C9A84C' }}>{tx.signature}</strong>
              <br />
              <Link href={APP_URL} style={styles.piedLien}>{APP_URL.replace(/^https?:\/\//, '')}</Link>
            </Text>
            <Text style={styles.piedPetit}>
              {piedReponse ? (
                <>{piedReponse}</>
              ) : reponseLeader ? (
                <>{tx.reponseLeader}</>
              ) : (
                <>
                  {tx.automatique}
                  <br />
                  {tx.contact}
                </>
              )}
              <br />
              ACCESLYBERTECH INC.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

// ---------- Éléments réutilisables

export function Paragraphe({ children }: { children: React.ReactNode }) {
  return <Text style={styles.paragraphe}>{children}</Text>
}

export function Bouton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Section style={{ textAlign: 'center', margin: '32px 0' }}>
      <Button href={href} style={styles.bouton}>{children}</Button>
    </Section>
  )
}

export function Encadre({ children }: { children: React.ReactNode }) {
  return <Section style={styles.encadre}>{children}</Section>
}

export function LigneEncadre({ libelle, valeur }: { libelle: string; valeur: React.ReactNode }) {
  return (
    <Text style={styles.ligneEncadre}>
      <span style={{ color: '#888888' }}>{libelle}</span>
      <br />
      <span style={{ color: '#1A2535', fontWeight: 'bold', fontSize: '16px' }}>{valeur}</span>
    </Text>
  )
}

export function Separateur() {
  return <Hr style={styles.separateur} />
}

export function Note({ children }: { children: React.ReactNode }) {
  return <Text style={styles.note}>{children}</Text>
}

const styles: Record<string, React.CSSProperties> = {
  body: { backgroundColor: '#F5F3EE', fontFamily: 'Arial, Helvetica, sans-serif', margin: 0, padding: '32px 0' },
  container: { maxWidth: '600px', margin: '0 auto', backgroundColor: '#FFFFFF', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  entete: { backgroundColor: '#1A2535', padding: '22px 24px' },
  logo: { display: 'inline-block', margin: '0 auto' },
  logoDroite: { display: 'block', marginLeft: 'auto' },
  logoGauche: { display: 'block' },
  membre: { color: '#C9A84C', fontSize: '11px', letterSpacing: '0.04em', margin: '4px 0 0', textAlign: 'left' as const },
  banniere: { width: '100%', maxWidth: '600px', display: 'block', height: 'auto' },
  filetOr: { backgroundColor: '#C9A84C', height: '4px', lineHeight: '4px', fontSize: '4px' },
  contenu: { padding: '40px 40px 24px' },
  titre: { color: '#1A2535', fontSize: '26px', fontWeight: 'bold', lineHeight: '34px', margin: '0 0 24px' },
  paragraphe: { color: '#333333', fontSize: '16px', lineHeight: '26px', margin: '0 0 18px' },
  bouton: { backgroundColor: '#C9A84C', color: '#1A2535', fontSize: '16px', fontWeight: 'bold', textDecoration: 'none', padding: '16px 36px', borderRadius: '8px', display: 'inline-block' },
  encadre: { backgroundColor: '#F5F3EE', borderLeft: '4px solid #C9A84C', borderRadius: '8px', padding: '20px 24px', margin: '8px 0 24px' },
  ligneEncadre: { fontSize: '13px', lineHeight: '22px', margin: '0 0 12px' },
  separateur: { borderColor: '#E8E2D0', margin: '28px 0' },
  note: { color: '#888888', fontSize: '13px', lineHeight: '21px', margin: '0 0 12px' },
  pied: { backgroundColor: '#1A2535', padding: '24px 40px', textAlign: 'center' },
  piedTexte: { color: '#E0E0E0', fontSize: '14px', lineHeight: '22px', margin: '0 0 12px' },
  piedLien: { color: '#E0E0E0', textDecoration: 'underline' },
  piedPetit: { color: '#9AA3B2', fontSize: '12px', lineHeight: '19px', margin: 0 },
}
