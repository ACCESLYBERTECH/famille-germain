import { cookies } from 'next/headers'
import { dict } from './index'
import { COOKIE_LANGUE, LANGUE_DEFAUT, estLangue, type Langue } from './types'

// Langue choisie par la personne (cookie posé par la bascule FR | EN) — français par défaut
export async function getLangue(): Promise<Langue> {
  const valeur = (await cookies()).get(COOKIE_LANGUE)?.value
  return estLangue(valeur) ? valeur : LANGUE_DEFAUT
}

export async function getT() {
  return dict(await getLangue())
}

// Langue du cookie seulement si la personne a déjà choisi (sinon null)
export async function langueCookie(): Promise<Langue | null> {
  const valeur = (await cookies()).get(COOKIE_LANGUE)?.value
  return estLangue(valeur) ? valeur : null
}
