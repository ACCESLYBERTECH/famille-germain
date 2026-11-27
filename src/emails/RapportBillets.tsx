import * as React from 'react'
import Gabarit, { Paragraphe, Encadre, LigneEncadre, Note } from './Gabarit'
import { dict, type Langue } from '@/i18n'

// Courriel qui accompagne le PDF du rapport des ventes de billets envoyé par un leader
// (dans la langue du leader qui l'envoie, comme le PDF)
export default function RapportBillets({ langue = 'fr', leader = 'Votre leader', courrielLeader = '', evenement = '', groupe = '', nombreBillets = 0, message = '' }: {
  langue?: Langue; leader?: string; courrielLeader?: string; evenement?: string; groupe?: string; nombreBillets?: number; message?: string
}) {
  const tr = dict(langue).rapportBillets
  const tl = dict(langue).leader
  return (
    <Gabarit langue={langue} apercu={tr.courrielApercu(leader)} titre={tr.titre} reponseLeader>
      <Paragraphe>{tr.bonjour}</Paragraphe>
      <Paragraphe><strong>{leader}</strong> {tr.vousEnvoie}</Paragraphe>
      {message && <Paragraphe>{langue === 'en' ? `“${message}”` : `« ${message} »`}</Paragraphe>}
      <Encadre>
        <LigneEncadre libelle={tl.triEvenement} valeur={evenement} />
        <LigneEncadre libelle={tl.groupe} valeur={groupe} />
        <LigneEncadre libelle={tr.billets} valeur={String(nombreBillets)} />
      </Encadre>
      {/* Signature du leader qui envoie le rapport */}
      <Paragraphe>
        <span style={{ color: '#999999', fontSize: '12px', letterSpacing: '0.05em' }}>{tr.votreLeader}</span><br />
        <strong>{leader}</strong>
        {courrielLeader && <><br /><a href={`mailto:${courrielLeader}`} style={{ color: '#2E86C1' }}>{courrielLeader}</a></>}
      </Paragraphe>
      <Note>{tr.confidentiel}</Note>
    </Gabarit>
  )
}
