import type { Langue } from './types'

// Formats selon la langue : dates, heures et argent
export function locale(langue: Langue): string {
  return langue === 'en' ? 'en-CA' : 'fr-CA'
}

// 239,00 $ (fr) · $239.00 (en)
export function formatArgent(montant: number | null | undefined, langue: Langue): string {
  const n = Number(montant ?? 0)
  return new Intl.NumberFormat(locale(langue), { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol' }).format(n)
}

// Date « telle qu'entrée » (les dates sont enregistrées en heure du Québec, écrites comme UTC)
function dateMur(dateStr: string): Date {
  const [d, t = '00:00'] = dateStr.split('T')
  const [a, m, j] = d.split('-').map(Number)
  const [h, min] = t.split(':').map(Number)
  return new Date(a, (m || 1) - 1, j || 1, h || 0, min || 0)
}

// « vendredi 8 janvier 2027 » · « Friday, January 8, 2027 »
export function dateLongue(dateStr: string | null | undefined, langue: Langue, avecJour = true): string {
  if (!dateStr) return ''
  return dateMur(dateStr).toLocaleDateString(locale(langue), {
    ...(avecJour ? { weekday: 'long' as const } : {}), day: 'numeric', month: 'long', year: 'numeric',
  })
}

// « 8 janv. 2027 » · « Jan 8, 2027 »
export function dateCourte(dateStr: string | null | undefined, langue: Langue): string {
  if (!dateStr) return ''
  return dateMur(dateStr).toLocaleDateString(locale(langue), { day: 'numeric', month: 'short', year: 'numeric' })
}

// « 19 h 30 » · « 7:30 PM »
export function heure(dateStr: string | null | undefined, langue: Langue): string {
  if (!dateStr) return ''
  const d = dateMur(dateStr)
  if (langue === 'en') return d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit', hour12: true }).replace('a.m.', 'AM').replace('p.m.', 'PM')
  return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`
}
