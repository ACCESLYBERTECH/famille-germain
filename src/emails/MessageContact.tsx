import * as React from 'react'
import Gabarit, { Paragraphe, Bouton, Encadre, LigneEncadre } from './Gabarit'

interface MessageContactProps {
  nomPCI: string
  courrielPCI: string
  numeroAmway: string | null
  role: string
  leader: string | null
  langue: string
  sujet: string
  message: string
  lienPCI: string
}

// Courriel reçu par l'administrateur (toujours en français)
export default function MessageContact({
  nomPCI = 'Prénom Nom', courrielPCI = 'pci@exemple.com', numeroAmway = null, role = 'pci',
  leader = null, langue = 'fr', sujet = 'Sujet', message = 'Message', lienPCI = '',
}: MessageContactProps) {
  return (
    <Gabarit
      apercu={`${nomPCI} : ${sujet}`}
      titre="Nouveau message (page Contact)"
      piedReponse={`Pour répondre à ${nomPCI}, cliquez simplement sur « Répondre » : votre réponse ira à ${courrielPCI}.`}
    >
      <Encadre>
        <LigneEncadre libelle="De" valeur={nomPCI} />
        <LigneEncadre libelle="Courriel" valeur={courrielPCI} />
        {numeroAmway && <LigneEncadre libelle="Numéro Amway" valeur={numeroAmway} />}
        <LigneEncadre libelle="Rôle" valeur={role} />
        {leader && <LigneEncadre libelle="Leader" valeur={leader} />}
        <LigneEncadre libelle="Langue" valeur={langue === 'en' ? 'Anglais' : 'Français'} />
      </Encadre>
      <Paragraphe><strong>Sujet : {sujet}</strong></Paragraphe>
      <Paragraphe>
        <span style={{ whiteSpace: 'pre-wrap' }}>{message}</span>
      </Paragraphe>
      <Bouton href={lienPCI}>Ouvrir la gestion des PCI</Bouton>
    </Gabarit>
  )
}
