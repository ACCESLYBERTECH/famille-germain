import * as React from 'react'
import Gabarit, { Paragraphe, Bouton, Encadre, LigneEncadre, Note, APP_URL } from './Gabarit'
import { dict, type Langue } from '@/i18n'
import { formatArgent } from '@/i18n/format'

interface ConfirmationBilletProps {
  prenom: string
  nom: string
  evenement: string
  ville: string
  date: string
  prix: string
  codeQR: string
  typeAchat?: 'billet' | 'banquet'
  facturesJointes?: number
  langue?: Langue
}

export default function ConfirmationBillet({ prenom = 'Prénom', nom = 'Nom', evenement = 'Événement', ville = 'Ville', date = 'Date', prix = '0.00', typeAchat = 'billet', facturesJointes = 0, langue = 'fr' }: ConfirmationBilletProps) {
  const t = dict(langue).courriels
  const tc = t.confirmation
  const banquet = typeAchat === 'banquet'
  return (
    <Gabarit
      langue={langue}
      apercu={banquet ? tc.sujetBanquet(evenement) : tc.apercuBillet(evenement)}
      titre={banquet ? tc.titreBanquet : tc.titreBillet}
    >
      <Paragraphe>{t.bonjour(`${prenom} ${nom}`)}</Paragraphe>
      <Paragraphe>{banquet ? tc.merciBanquet : tc.merciBillet}</Paragraphe>
      <Encadre>
        <LigneEncadre libelle={banquet ? tc.banquet : tc.evenement} valeur={evenement} />
        {ville && <LigneEncadre libelle={tc.lieu} valeur={ville} />}
        {date && <LigneEncadre libelle={tc.date} valeur={date} />}
        <LigneEncadre libelle={tc.prix} valeur={Number(prix) === 0 ? tc.sansFrais : formatArgent(Number(prix), langue)} />
      </Encadre>
      <Paragraphe>
        {tc.qr1} <strong>{tc.qrFort}</strong> {tc.qr2} <strong>{tc.qrFort2}</strong>{tc.qr3}
      </Paragraphe>
      <Bouton href={`${APP_URL}/evenements/mes-billets`}>{tc.bouton}</Bouton>
      <Note>{facturesJointes > 0 ? tc.facturesJointes(facturesJointes) : tc.facturesDispo}</Note>
    </Gabarit>
  )
}
