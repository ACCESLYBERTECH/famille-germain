'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useT } from '@/i18n/client'
import ChoixLangue from '@/components/ChoixLangue'

export default function ReinitialiserMotDePassePage() {
  const [motDePasse, setMotDePasse] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)
  const [succes, setSucces] = useState(false)
  const router = useRouter()
  const supabase = createClient()
  const t = useT()
  const tm = t.motDePasse

  async function handleReinitialiser() {
    setErreur('')
    if (!motDePasse || !confirmation) { setErreur(t.commun.remplirTousLesChamps); return }
    if (motDePasse.length < 8) { setErreur(t.commun.motDePasseMin); return }
    if (motDePasse !== confirmation) { setErreur(tm.pasIdentiques); return }

    setChargement(true)

    // Lien reçu par courriel : ?token_hash=...&type=recovery
    // Le lien n'est validé qu'au moment d'enregistrer (un aperçu automatique du courriel ne peut pas l'utiliser)
    const params = new URLSearchParams(window.location.search)
    const tokenHash = params.get('token_hash')
    if (tokenHash) {
      const { error: erreurLien } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash })
      if (erreurLien) {
        setErreur(tm.lienExpire)
        setChargement(false)
        return
      }
    }

    const { error } = await supabase.auth.updateUser({ password: motDePasse })

    if (error) {
      setErreur(tm.erreurReinit)
      setChargement(false)
      return
    }

    setSucces(true)
    setChargement(false)
    setTimeout(() => router.push('/connexion'), 3000)
  }

  if (succes) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#F5F3EE' }}>
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#4CAF7D' }}>
            <span className="text-white text-3xl">✓</span>
          </div>
          <h1 className="text-xl font-bold mb-2" style={{ color: '#1A2535' }}>{tm.modifieTitre}</h1>
          <p className="text-sm" style={{ color: '#666666' }}>{tm.redirection}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#F5F3EE' }}>
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="flex justify-end -mt-2 -mr-2 mb-2"><ChoixLangue fond="clair" /></div>
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold" style={{ color: '#1A2535' }}>{tm.nouveauTitre}</h1>
          <p className="text-sm mt-1" style={{ color: '#666666' }}>{tm.nouveauSousTitre}</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{tm.nouveau}</label>
            <input type="password" value={motDePasse} onChange={e => setMotDePasse(e.target.value)} className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: '#E0E0E0' }} placeholder="••••••••" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{tm.confirmer}</label>
            <input type="password" value={confirmation} onChange={e => setConfirmation(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleReinitialiser()} className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: '#E0E0E0' }} placeholder="••••••••" />
          </div>

          {erreur && <p className="text-sm text-center" style={{ color: '#E57373' }}>{erreur}</p>}

          <button onClick={handleReinitialiser} disabled={chargement} className="w-full py-3 rounded-lg text-white font-medium text-sm disabled:opacity-50" style={{ backgroundColor: '#C9A84C' }}>
            {chargement ? t.commun.sauvegarde : tm.reinitialiser}
          </button>
        </div>
      </div>
    </div>
  )
}