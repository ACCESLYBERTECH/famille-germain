'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useLangue, useT } from '@/i18n/client'
import type { Langue } from '@/i18n/types'

// Bascule FR | EN — sur fond marine (barre du haut) ou sur fond clair (connexion, inscription)
export default function ChoixLangue({ fond = 'sombre', className = '' }: { fond?: 'sombre' | 'clair'; className?: string }) {
  const langue = useLangue()
  const t = useT()
  const router = useRouter()
  const [enCours, setEnCours] = useState(false)

  async function choisir(l: Langue) {
    if (l === langue || enCours) return
    setEnCours(true)
    await fetch('/api/langue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ langue: l }),
    }).catch(() => null)
    router.refresh()
    setEnCours(false)
  }

  const sombre = fond === 'sombre'
  return (
    <div role="group" aria-label={t.langue.choisir} className={`inline-flex rounded-lg overflow-hidden text-xs font-bold flex-shrink-0 ${className}`} style={{ border: `1px solid ${sombre ? 'rgba(201,168,76,0.6)' : '#C9A84C'}` }}>
      {(['fr', 'en'] as Langue[]).map(l => {
        const actif = l === langue
        return (
          <button
            key={l}
            type="button"
            onClick={() => choisir(l)}
            aria-pressed={actif}
            title={l === 'fr' ? t.langue.titreFr : t.langue.titreEn}
            lang={l}
            className="px-2.5 py-1.5 transition-colors disabled:opacity-60"
            disabled={enCours}
            style={actif
              ? { backgroundColor: '#C9A84C', color: '#1A2535' }
              : { backgroundColor: 'transparent', color: sombre ? '#E0E0E0' : '#1A2535' }}
          >
            {l === 'fr' ? t.langue.fr : t.langue.en}
          </button>
        )
      })}
    </div>
  )
}
