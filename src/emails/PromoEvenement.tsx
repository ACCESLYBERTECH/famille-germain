import { Text, Section, Row, Column } from '@react-email/components'
import * as React from 'react'
import Gabarit, { Paragraphe, Bouton, Separateur, Note } from './Gabarit'
import { maintenantQuebec } from '@/lib/heureQuebec'
import { dict, type Langue } from '@/i18n'
import { dateLongue, heure, formatArgent } from '@/i18n/format'

interface Palier {
  prix: number
  date_fin: string
  ordre: number
}

interface PromoEvenementProps {
  prenom: string
  nomEvenement: string
  description: string
  dateDebut: string
  dateFin: string
  lieu: string
  villes: string[]
  acces: 'public' | 'leadership'
  aBillets: boolean
  aBanquet: boolean
  banquetNom?: string | null
  banquetPrix?: number | null
  paliers: Palier[]
  imageUrl?: string
  lienAchat: string
  appUrl: string
  langue?: Langue
}


function memeJour(date1: string, date2: string): boolean {
  return date1.split('T')[0] === date2.split('T')[0]
}

export default function PromoEvenement({
  prenom = 'Prénom',
  nomEvenement = "Nom de l'événement",
  description = '',
  dateDebut,
  dateFin,
  lieu = '',
  villes = [],
  acces = 'public',
  aBillets = true,
  aBanquet = false,
  banquetNom = null,
  banquetPrix = null,
  paliers = [],
  imageUrl,
  lienAchat = '#',
  langue = 'fr',
}: PromoEvenementProps) {
  const tp = dict(langue).promo
  const formatDateLongue = (d: string) => dateLongue(d.split('T')[0], langue)
  const formatDateCourte = (d: string) => dateLongue(d.split('T')[0], langue, false)
  const formatHeure = (d: string) => heure(d, langue)
  const argent = (n: number) => formatArgent(n, langue)
  const unSeulJour = memeJour(dateDebut, dateFin)
  const typeLabel = aBillets ? (unSeulJour ? tp.session : tp.congres) : tp.informatif

  const paliersTries = [...paliers].sort((a, b) => a.ordre - b.ordre)
  const maintenant = maintenantQuebec()
  const indexTrouve = paliersTries.findIndex(p => new Date(p.date_fin) > maintenant)
  const indexActuel = paliersTries.length === 0 ? -1 : (indexTrouve === -1 ? paliersTries.length - 1 : indexTrouve)

  const lieuTexte = villes.length > 1 ? villes.join(' · ') : (lieu || villes[0] || '')

  return (
    <Gabarit
      langue={langue}
      apercu={`${nomEvenement} — ${formatDateCourte(dateDebut)}`}
      banniere={imageUrl ? { src: imageUrl, alt: nomEvenement } : undefined}
    >
      {/* Badges */}
      <Text style={{ margin: '0 0 14px' }}>
        <span style={badge}>{typeLabel}</span>
        {acces === 'leadership' && <span style={{ ...badge, ...badgeOr }}>👑 LEADERSHIP</span>}
        {aBanquet && <span style={{ ...badge, ...badgeOr }}>🍽️ BANQUET</span>}
      </Text>

      <Text style={titre}>{nomEvenement}</Text>

      <Paragraphe>{tp.bonjour(prenom)}</Paragraphe>
      {description && <Description texte={description} />}

      {/* Quand / Où */}
      <Section style={blocInfos}>
        <Row>
          <Column style={{ verticalAlign: 'top', paddingRight: '12px' }}>
            <Text style={etiquette}>{tp.quand}</Text>
            {unSeulJour ? (
              <Text style={valeur}>
                <span style={{ textTransform: 'capitalize' }}>{formatDateLongue(dateDebut)}</span><br />
                {tp.deA(formatHeure(dateDebut), formatHeure(dateFin))}
              </Text>
            ) : (
              <Text style={valeur}>
                {tp.du} {formatDateCourte(dateDebut)}<br />
                {tp.au} {formatDateCourte(dateFin)}
              </Text>
            )}
          </Column>
        </Row>
        {lieuTexte && (
          <Row>
            <Column style={{ verticalAlign: 'top', paddingTop: '14px' }}>
              <Text style={etiquette}>{villes.length > 1 ? tp.plusieursVilles : tp.lieu}</Text>
              <Text style={valeur}>{lieuTexte}</Text>
            </Column>
          </Row>
        )}
      </Section>

      {/* Tarifs */}
      {aBillets && paliersTries.length > 0 && (
        <>
          <Text style={{ ...etiquette, margin: '28px 0 10px' }}>{tp.tarifs}</Text>
          {paliersTries.map((p, i) => {
            const actuel = i === indexActuel
            const passe = indexActuel !== -1 && i < indexActuel
            return (
              <Section key={i} style={actuel ? palierActuel : palier}>
                <Row>
                  <Column>
                    <Text style={actuel ? palierPrixActuel : { ...palierPrix, textDecoration: passe ? 'line-through' : 'none' }}>
                      {argent(p.prix)}
                    </Text>
                  </Column>
                  <Column align="right">
                    <Text style={actuel ? palierDateActuel : palierDate}>
                      {actuel ? tp.tarifActuel : ''}{tp.jusquau(formatDateCourte(p.date_fin))}
                    </Text>
                  </Column>
                </Row>
              </Section>
            )
          })}
          <Note>{tp.taxes}</Note>
        </>
      )}

      {/* Banquet */}
      {aBanquet && banquetNom && (
        <Section style={banquet}>
          <Text style={banquetTitre}>🍽️ {banquetNom}</Text>
          <Text style={banquetTexte}>
            {banquetPrix != null && banquetPrix > 0
              ? tp.banquetInclus(argent(banquetPrix))
              : tp.banquetOffert}
          </Text>
        </Section>
      )}

      <Bouton href={lienAchat}>{aBillets ? tp.prendreBillets : tp.plusDetails}</Bouton>

      <Separateur />
      <Note>{tp.consentement}</Note>
    </Gabarit>
  )
}

// Description de l'événement, mise en forme simplement à partir du texte de l'admin :
//  - chaque retour à la ligne est conservé ; une ligne vide sépare deux paragraphes
//  - une ligne courte toute seule (ex. « Longueuil ») devient un sous-titre
//  - « Conférenciers : ... » → « Conférenciers : » en gras
function Description({ texte }: { texte: string }) {
  const lignes = texte.replace(/\r/g, '').split('\n').map(l => l.trim())
  const estSousTitre = (l: string) => l.length > 0 && l.length <= 32 && !l.includes(':') && !/[.,!?]$/.test(l)
  const elements: React.ReactNode[] = []
  let paragraphe: React.ReactNode[] = []
  const fermer = () => {
    if (paragraphe.length > 0) elements.push(<Text key={`p${elements.length}`} style={descTexte}>{paragraphe}</Text>)
    paragraphe = []
  }
  lignes.forEach((l, i) => {
    if (!l) { fermer(); return }
    // Un sous-titre seulement s'il est suivi d'autres lignes (sinon c'est une phrase courte)
    if (estSousTitre(l) && lignes[i + 1]) {
      fermer()
      elements.push(<Text key={`t${i}`} style={descSousTitre}>{l}</Text>)
      return
    }
    const deuxPoints = l.indexOf(':')
    const contenu = deuxPoints > 0 && deuxPoints <= 30
      ? <><strong style={{ color: '#1A2535' }}>{l.slice(0, deuxPoints + 1)}</strong>{l.slice(deuxPoints + 1)}</>
      : l
    if (paragraphe.length > 0) paragraphe.push(<br key={`b${i}`} />)
    paragraphe.push(<React.Fragment key={`l${i}`}>{contenu}</React.Fragment>)
  })
  fermer()
  return <Section style={{ margin: '0 0 22px' }}>{elements}</Section>
}

const descTexte: React.CSSProperties = { color: '#444444', fontSize: '15px', lineHeight: '24px', margin: '0 0 14px' }
const descSousTitre: React.CSSProperties = { color: '#C9A84C', fontSize: '13px', fontWeight: 'bold', letterSpacing: '1px', textTransform: 'uppercase', margin: '18px 0 4px', borderBottom: '1px solid #EEE7D4', paddingBottom: '4px' }
const titre: React.CSSProperties = { color: '#1A2535', fontSize: '28px', fontWeight: 'bold', lineHeight: '36px', margin: '0 0 22px' }
const badge: React.CSSProperties = { display: 'inline-block', padding: '5px 12px', borderRadius: '999px', fontSize: '11px', fontWeight: 'bold', letterSpacing: '0.8px', backgroundColor: '#1A2535', color: '#C9A84C', marginRight: '6px' }
const badgeOr: React.CSSProperties = { backgroundColor: '#C9A84C', color: '#1A2535' }
const blocInfos: React.CSSProperties = { backgroundColor: '#F5F3EE', borderLeft: '4px solid #C9A84C', borderRadius: '8px', padding: '20px 24px', margin: '8px 0 0' }
const etiquette: React.CSSProperties = { color: '#C9A84C', fontSize: '12px', fontWeight: 'bold', letterSpacing: '0.8px', margin: '0 0 4px' }
const valeur: React.CSSProperties = { color: '#1A2535', fontSize: '17px', fontWeight: 'bold', lineHeight: '25px', margin: 0 }
const palier: React.CSSProperties = { backgroundColor: '#F5F3EE', borderRadius: '8px', padding: '12px 18px', marginBottom: '8px' }
const palierActuel: React.CSSProperties = { backgroundColor: '#C9A84C', borderRadius: '8px', padding: '14px 18px', marginBottom: '8px' }
const palierPrix: React.CSSProperties = { color: '#888888', fontSize: '16px', fontWeight: 'bold', margin: 0 }
const palierPrixActuel: React.CSSProperties = { color: '#1A2535', fontSize: '20px', fontWeight: 'bold', margin: 0 }
const palierDate: React.CSSProperties = { color: '#999999', fontSize: '13px', margin: 0 }
const palierDateActuel: React.CSSProperties = { color: '#1A2535', fontSize: '13px', fontWeight: 'bold', margin: 0 }
const banquet: React.CSSProperties = { backgroundColor: '#1A2535', borderRadius: '10px', padding: '18px 24px', margin: '24px 0 0' }
const banquetTitre: React.CSSProperties = { color: '#C9A84C', fontSize: '16px', fontWeight: 'bold', margin: '0 0 6px' }
const banquetTexte: React.CSSProperties = { color: '#E0E0E0', fontSize: '14px', lineHeight: '22px', margin: 0 }
