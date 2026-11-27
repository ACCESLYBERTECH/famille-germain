// Langues de la plateforme : français par défaut, anglais au choix (bascule FR | EN)
export type Langue = 'fr' | 'en'
export const LANGUES: Langue[] = ['fr', 'en']
export const LANGUE_DEFAUT: Langue = 'fr'
export const COOKIE_LANGUE = 'langue'

export function estLangue(v: unknown): v is Langue {
  return v === 'fr' || v === 'en'
}
