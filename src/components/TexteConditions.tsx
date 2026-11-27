import { sectionsConditions } from '@/i18n/conditions'
import type { Langue } from '@/i18n/types'

// Corps des conditions d'utilisation (page /conditions et fenêtre de l'inscription)
export default function TexteConditions({ langue, grand = false }: { langue: Langue; grand?: boolean }) {
  return (
    <>
      {sectionsConditions(langue).map(s => (
        <section key={s.titre}>
          <h3 className={grand ? 'text-lg font-bold mb-3' : 'font-bold mb-2'} style={{ color: '#C9A84C' }}>{s.titre}</h3>
          {s.paragraphes.map((p, i) => <p key={i} className={i > 0 ? 'mt-2' : ''}>{p}</p>)}
          {s.liste && (
            <ul className={`list-disc ${grand ? 'ml-6' : 'ml-5'} mt-2 space-y-1`}>
              {s.liste.map(l => <li key={l}>{l}</li>)}
            </ul>
          )}
        </section>
      ))}
    </>
  )
}
