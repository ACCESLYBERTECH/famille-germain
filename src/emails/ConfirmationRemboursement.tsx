import * as React from 'react'
import Gabarit, { Paragraphe, Encadre, LigneEncadre, Note } from './Gabarit'
import { dict, type Langue } from '@/i18n'
import { formatArgent } from '@/i18n/format'

interface ConfirmationRemboursementProps {
  prenom: string
  nom: string
  evenement: string
  ville: string
  montant: string
  langue?: Langue
}

export default function ConfirmationRemboursement({ prenom = 'Prénom', nom = 'Nom', evenement = 'Événement', ville = 'Ville', montant = '0.00', langue = 'fr' }: ConfirmationRemboursementProps) {
  const t = dict(langue).courriels
  const tr = t.remboursement
  return (
    <Gabarit langue={langue} apercu={tr.apercu(evenement)} titre={tr.titre}>
      <Paragraphe>{t.bonjour(`${prenom} ${nom}`)}</Paragraphe>
      <Paragraphe>{tr.texte}</Paragraphe>
      <Encadre>
        <LigneEncadre libelle={tr.evenement} valeur={evenement} />
        {ville && <LigneEncadre libelle={tr.lieu} valeur={ville} />}
        <LigneEncadre libelle={tr.montant} valeur={formatArgent(Number(montant), langue)} />
      </Encadre>
      <Paragraphe>
        {tr.delai1} <strong>{tr.delaiFort}</strong>{tr.delai2}
      </Paragraphe>
      <Note>{tr.note}</Note>
    </Gabarit>
  )
}
