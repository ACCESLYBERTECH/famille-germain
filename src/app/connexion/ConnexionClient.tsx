'use client'

import ChampMotDePasse from '@/components/ChampMotDePasse'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useT } from '@/i18n/client'
import ChoixLangue from '@/components/ChoixLangue'

// enConstruction : lu côté serveur dans la table « reglages » (interrupteur du tableau de bord admin)
export default function ConnexionClient({ enConstruction }: { enConstruction: boolean }) {
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [inscriptionFermee, setInscriptionFermee] = useState(false)
  const [mdpFerme, setMdpFerme] = useState(false)
  const [chargement, setChargement] = useState(false)
  const supabase = createClient()
  const t = useT()

  async function handleConnexion() {
    setChargement(true)
    setErreur('')

    let courriel = identifiant.trim()

    if (!courriel.includes('@')) {
      const res = await fetch('/api/auth/resoudre-identifiant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifiant: courriel }),
      })

      const data = await res.json()

      if (!res.ok) {
        setErreur(data.error ?? t.connexion.identifiantIntrouvable)
        setChargement(false)
        return
      }

      courriel = data.courriel
    }

    const { error, data } = await supabase.auth.signInWithPassword({
      email: courriel,
      password: motDePasse,
    })

    if (error) {
      setErreur(t.connexion.erreurIdentifiants)
      setChargement(false)
      return
    }

    // Langue : garde celle choisie avant la connexion, sinon reprend celle de la fiche (nouvel appareil)
    await fetch('/api/langue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sync: true }) }).catch(() => null)
    await new Promise(r => setTimeout(r, 300))
    window.location.href = '/'
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8" style={{ backgroundColor: '#F5F3EE' }}>
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden w-full max-w-md">

        {/* En-tête navy : Yager Group en premier et plus gros, puis Famille Germain « Membre du Yager Group » */}
        <div className="relative flex flex-col items-center gap-3 sm:gap-4 py-6 sm:py-7 px-4 sm:px-8" style={{ backgroundColor: '#1A2535' }}>
          <ChoixLangue className="absolute top-3 right-3" />
          <img src="/logo-yager.png" alt="Yager Group" className="h-16 sm:h-20 w-auto max-w-full object-contain" />
          <div className="w-3/5 h-px" style={{ backgroundColor: 'rgba(201,168,76,0.5)' }} />
          <div className="flex flex-col items-center">
            <img src="/logo-germain.png" alt={t.commun.famille} className="h-9 sm:h-11 w-auto object-contain" />
            <span className="text-xs tracking-wide mt-1" style={{ color: '#C9A84C' }}>{t.commun.membreYager}</span>
          </div>
        </div>

        {/* Contenu */}
        <div className="p-6 sm:p-8">
          <div className="text-center mb-8">
            <p className="text-sm" style={{ color: '#666666' }}>{t.connexion.espaceMembres}</p>
            {enConstruction && (
              <p className="mt-4 px-3 py-2.5 rounded-lg text-sm font-bold" style={{ color: '#C62828', backgroundColor: '#FDECEA', border: '1px solid #F5C2C0' }}>
                🚧 {t.connexion.enConstruction}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{t.connexion.identifiant}</label>
              <input type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={identifiant} onChange={e => setIdentifiant(e.target.value)} className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: '#E0E0E0' }} placeholder={t.commun.placeholderCourriel} />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium" style={{ color: '#1A2535' }}>{t.connexion.motDePasse}</label>
                <a href="/mot-de-passe-oublie" onClick={e => { if (enConstruction) { e.preventDefault(); setMdpFerme(true) } }} className="text-xs hover:underline" style={{ color: '#2E86C1' }}>{t.connexion.oublie}</a>
              </div>
              {mdpFerme && (
                <div className="mb-2 px-3 py-2 rounded-lg text-xs" style={{ backgroundColor: '#FDECEA', border: '1px solid #F5C2C0' }}>
                  <p className="font-bold" style={{ color: '#C62828' }}>🚧 {t.connexion.mdpFerme}</p>
                </div>
              )}
              <ChampMotDePasse autoComplete="current-password" value={motDePasse} onChange={e => setMotDePasse(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleConnexion()} className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: '#E0E0E0' }} placeholder="••••••••" />
            </div>

            {erreur && <p className="text-sm text-center" style={{ color: '#E57373' }}>{erreur}</p>}

            <button onClick={handleConnexion} disabled={chargement} className="w-full py-3 rounded-lg text-white font-medium text-sm transition-opacity hover:opacity-90 disabled:opacity-50" style={{ backgroundColor: '#C9A84C' }}>
              {chargement ? t.connexion.connexionEnCours : t.connexion.seConnecter}
            </button>

            <p className="text-center text-sm" style={{ color: '#666666' }}>
              {t.connexion.pasDeCompte}{' '}
              <a href="/inscription" onClick={e => { if (enConstruction) { e.preventDefault(); setInscriptionFermee(true) } }} style={{ color: '#2E86C1' }} className="font-medium hover:underline whitespace-nowrap">{t.connexion.creerCompte}</a>
            </p>
            {inscriptionFermee && (
              <p className="text-sm text-center font-bold" style={{ color: '#C62828' }}>🚧 {t.connexion.inscriptionFermee}</p>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
