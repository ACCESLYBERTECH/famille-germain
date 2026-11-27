'use client'

import { useMemo } from 'react'
import { arbreGroupes, SANS_GROUPE } from '@/lib/groupes'
import { useLangue, useT } from '@/i18n/client'
import { dict } from '@/i18n'

interface Props {
  valeur: string
  onChange: (valeur: string) => void
  elements: { groupe: string | null | undefined; leader_id: string | null | undefined }[]
  filtreLeader?: string
  // Nom à afficher pour chaque leader propriétaire de groupes
  nomLeader?: (leaderId: string) => string | null
  // Vue leader : ses propres groupes s'appellent « Mes groupes », les autres ont un 🔒
  moiId?: string
  className?: string
  // Vrai : suit la langue choisie (page des leaders). Les pages admin restent en français.
  traduire?: boolean
}

const ESPACE = '   '

// Liste déroulante des groupes en arbre (une section par leader, sous-groupes indentés)
export default function FiltreGroupe({ valeur, onChange, elements, filtreLeader = '', nomLeader, moiId, className, traduire = false }: Props) {
  const tTraduit = useT().leader
  const langueChoisie = useLangue()
  const tl = traduire ? tTraduit : dict('fr').leader
  const langue = traduire ? langueChoisie : 'fr'
  const { sections, sansGroupe } = useMemo(() => arbreGroupes(elements, filtreLeader), [elements, filtreLeader])

  const titreSection = (leaderId: string) => {
    if (moiId && leaderId === moiId) return tl.mesGroupes
    const nom = leaderId ? nomLeader?.(leaderId) ?? null : null
    const titre = leaderId ? tl.groupesDe(nom) : tl.pciSansLeader
    return moiId ? `${titre} 🔒` : titre
  }

  // « Mes groupes » en premier, puis les autres leaders par ordre alphabétique
  const sectionsTriees = [...sections].sort((a, b) => {
    if (moiId && a.leaderId === moiId) return -1
    if (moiId && b.leaderId === moiId) return 1
    return titreSection(a.leaderId).localeCompare(titreSection(b.leaderId), langue === 'en' ? 'en-CA' : 'fr-CA')
  })

  const options = (s: typeof sections[number]) => s.noeuds.map(n => (
    <option key={n.valeur} value={n.valeur}>
      {ESPACE.repeat(n.niveau)}{n.niveau > 0 ? '└ ' : ''}{n.nom} ({n.nombre})
    </option>
  ))

  return (
    <select className={className ?? 'border rounded-lg px-3 py-2 text-sm outline-none max-w-full'} style={{ borderColor: '#E0E0E0' }} value={valeur} onChange={e => onChange(e.target.value)}>
      <option value="">{tl.tousGroupes}</option>
      {sectionsTriees.length === 1 && !(moiId && sectionsTriees[0].leaderId !== moiId)
        ? options(sectionsTriees[0])
        : sectionsTriees.map(s => (
            <optgroup key={s.leaderId || 'sans-leader'} label={titreSection(s.leaderId)}>
              {options(s)}
            </optgroup>
          ))}
      {sansGroupe > 0 && <option value={SANS_GROUPE}>{tl.sansGroupe} ({sansGroupe})</option>}
    </select>
  )
}
