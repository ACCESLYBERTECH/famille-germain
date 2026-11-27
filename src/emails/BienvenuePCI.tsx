import * as React from 'react'
import Gabarit, { Paragraphe, Bouton, Encadre, Note, APP_URL } from './Gabarit'
import { dict, type Langue } from '@/i18n'

interface BienvenuePCIProps {
  prenom: string
  nom: string
  langue?: Langue
}

export default function BienvenuePCI({ prenom = 'Prénom', nom = 'Nom', langue = 'fr' }: BienvenuePCIProps) {
  const t = dict(langue).courriels
  const tb = t.bienvenue
  return (
    <Gabarit langue={langue} apercu={tb.apercu} titre={tb.titre(prenom)}>
      <Paragraphe>{t.bonjour(`${prenom} ${nom}`)}</Paragraphe>
      <Paragraphe>
        {tb.approuve1} <strong>{tb.approuveFort}</strong>{tb.approuve2}
      </Paragraphe>
      <Encadre>
        <Paragraphe><strong>{tb.peutTitre}</strong></Paragraphe>
        <Paragraphe>{tb.peut1}<br />{tb.peut2}<br />{tb.peut3}</Paragraphe>
      </Encadre>
      <Bouton href={`${APP_URL}/connexion`}>{tb.bouton}</Bouton>
      <Note>{tb.note}</Note>
    </Gabarit>
  )
}
