'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import Navbar from '@/components/Navbar'
import { useT } from '@/i18n/client'

export default function ContactPage() {
  const [form, setForm] = useState({ sujet: '', message: '' })
  const [envoye, setEnvoye] = useState(false)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')
  const [prenom, setPrenom] = useState('')
  const [role, setRole] = useState('')
  const t = useT()
  const tc = t.contact

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from('comptes').select('prenom_1, role').eq('id', user.id).single().then(({ data }) => {
          if (data) {
            setPrenom(data.prenom_1 ?? '')
            setRole(data.role ?? '')
          }
        })
      }
    })
  }, [])

  async function handleEnvoyer() {
    if (!form.sujet || !form.message) return
    setChargement(true)
    setErreur('')
    try {
      const rep = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sujet: form.sujet, message: form.message }),
      })
      if (!rep.ok) throw new Error()
      setEnvoye(true)
    } catch {
      setErreur(tc.erreur)
    } finally {
      setChargement(false)
    }
  }

  const inputClass = "w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400"

  if (envoye) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
        <Navbar prenom={prenom} role={role} />
        <div className="max-w-xl mx-auto pt-12 px-4 text-center">
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#4CAF7D' }}>
              <span className="text-white text-3xl">✓</span>
            </div>
            <h1 className="text-xl font-bold mb-2" style={{ color: '#1A2535' }}>{tc.envoyeTitre}</h1>
            <p className="text-sm mb-6" style={{ color: '#666666' }}>{tc.envoyeTexte}</p>
            <a href="/" className="inline-block px-6 py-3 rounded-lg text-white font-medium text-sm" style={{ backgroundColor: '#C9A84C' }}>
              {tc.retourAccueil}
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={prenom} role={role} />
      <div className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6" style={{ color: '#1A2535' }}>{tc.titre}</h1>
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{tc.sujet}</label>
            <input maxLength={200} className={inputClass} style={{ borderColor: '#E0E0E0' }} placeholder={tc.placeholderSujet} value={form.sujet} onChange={e => setForm(f => ({ ...f, sujet: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{tc.message}</label>
            <textarea maxLength={5000} className={inputClass} style={{ borderColor: '#E0E0E0' }} rows={5} placeholder={tc.placeholderMessage} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} />
          </div>
          {erreur && (
            <p className="text-sm rounded-lg px-4 py-2.5" style={{ backgroundColor: '#FDECEA', color: '#B3261E' }}>{erreur}</p>
          )}
          <button onClick={handleEnvoyer} disabled={chargement || !form.sujet || !form.message} className="w-full py-3 rounded-lg text-white font-medium text-sm disabled:opacity-50" style={{ backgroundColor: '#C9A84C' }}>
            {chargement ? t.commun.envoi : tc.envoyer}
          </button>
        </div>
      </div>
    </div>
  )
}