import * as React from 'react'
import Gabarit, { Paragraphe, Bouton, Note } from './Gabarit'
import { dict, type Langue } from '@/i18n'

export default function ReinitialisationMotDePasse({ prenom = '', lien = '', langue = 'fr' }: { prenom?: string; lien: string; langue?: Langue }) {
  const tm = dict(langue).courriels.motDePasse
  return (
    <Gabarit langue={langue} apercu={tm.apercu} titre={tm.titre}>
      <Paragraphe>{tm.bonjour(prenom)}</Paragraphe>
      <Paragraphe>{tm.texte}</Paragraphe>
      <Paragraphe>{tm.cliquez}</Paragraphe>
      <Bouton href={lien}>{tm.bouton}</Bouton>
      <Note>{tm.expire}</Note>
      <Note>{tm.ignorer}</Note>
    </Gabarit>
  )
}
