'use client'

import { useState } from 'react'
import { useT } from '@/i18n/client'
import ChoixLangue from '@/components/ChoixLangue'

// enConstruction : plateforme fermée → « Mot de passe oublié » est désactivé pour tout le monde (voir aussi l'API)
export default function MotDePasseOublieClient({ enConstruction }: { enConstruction: boolean }) {
  const [courriel, setCourriel] = useState('')
  const [envoye, setEnvoye] = useState(false)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')
  const t = useT()
  const tm = t.motDePasse

  async function handleEnvoyer() {
    if (!courriel) { setErreur(tm.entrerCourriel); return }
    setChargement(true)
    setErreur('')

    // Le site envoie lui-même le courriel (gabarit avec logos, dans la langue de la personne)
    const res = await fetch('/api/auth/mot-de-passe-oublie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courriel }),
    })

    if (!res.ok) {
      setErreur(tm.courrielInvalide)
      setChargement(false)
      return
    }

    setEnvoye(true)
    setChargement(false)
  }

  if (enConstruction) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#F5F3EE' }}>
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md text-center space-y-5">
          <div className="flex justify-end -mt-2 -mr-2"><ChoixLangue fond="clair" /></div>
          <h1 className="text-2xl font-bold" style={{ color: '#1A2535' }}>{tm.oublieTitre}</h1>
          <p className="px-3 py-3 rounded-lg text-sm font-bold" style={{ color: '#C62828', backgroundColor: '#FDECEA', border: '1px solid #F5C2C0' }}>
            🚧 {t.connexion.mdpFerme}
          </p>
          <a href="/connexion" className="inline-block text-sm hover:underline" style={{ color: '#2E86C1' }}>{t.commun.flecheRetourConnexion}</a>
        </div>
      </div>
    )
  }

  if (envoye) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#F5F3EE' }}>
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#4CAF7D' }}>
            <span className="text-white text-3xl">✓</span>
          </div>
          <h1 className="text-xl font-bold mb-2" style={{ color: '#1A2535' }}>{tm.envoyeTitre}</h1>
          <p className="text-sm mb-6" style={{ color: '#666666' }}>
            {tm.envoyeTexte}
          </p>
          <a href="/connexion" className="inline-block px-6 py-3 rounded-lg text-white font-medium text-sm" style={{ backgroundColor: '#C9A84C' }}>
            {t.commun.retourConnexion}
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#F5F3EE' }}>
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="flex justify-end -mt-2 -mr-2 mb-2"><ChoixLangue fond="clair" /></div>
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold" style={{ color: '#1A2535' }}>{tm.oublieTitre}</h1>
          <p className="text-sm mt-1" style={{ color: '#666666' }}>{tm.oublieSousTitre}</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{t.commun.courriel}</label>
            <input type="email" value={courriel} onChange={e => setCourriel(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleEnvoyer()} className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: '#E0E0E0' }} placeholder={t.commun.placeholderCourriel} />
          </div>

          {erreur && <p className="text-sm text-center" style={{ color: '#E57373' }}>{erreur}</p>}

          <button onClick={handleEnvoyer} disabled={chargement} className="w-full py-3 rounded-lg text-white font-medium text-sm disabled:opacity-50" style={{ backgroundColor: '#C9A84C' }}>
            {chargement ? t.commun.envoi : tm.envoyerLien}
          </button>

          <p className="text-center text-sm">
            <a href="/connexion" className="hover:underline" style={{ color: '#2E86C1' }}>{t.commun.flecheRetourConnexion}</a>
          </p>
        </div>
      </div>
    </div>
  )
}
