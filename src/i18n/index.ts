import { fr, type Dictionnaire } from './fr'
import { en } from './en'
import type { Langue } from './types'

export type { Dictionnaire } from './fr'
export * from './types'

const dictionnaires: Record<Langue, Dictionnaire> = { fr, en }

export function dict(langue: Langue): Dictionnaire {
  return dictionnaires[langue] ?? fr
}

// Contenu écrit par l'admin en deux langues : la version anglaise si elle existe, sinon le français
export function texteLangue(langue: Langue, francais: string | null | undefined, anglais: string | null | undefined): string {
  if (langue === 'en' && anglais && anglais.trim()) return anglais
  return francais ?? ''
}
