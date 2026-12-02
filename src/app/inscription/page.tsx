'use client'

import ChampMotDePasse from '@/components/ChampMotDePasse'
import { EN_CONSTRUCTION } from '@/lib/enConstruction'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLangue, useT } from '@/i18n/client'
import ChoixLangue from '@/components/ChoixLangue'
import TexteConditions from '@/components/TexteConditions'

interface Leader {
  id: string
  prenom_1: string
  nom_1: string
  prenom_2: string | null
  nom_2: string | null
}

const PROVINCES_CANADA = [
  'Alberta', 'Colombie-Britannique', 'Île-du-Prince-Édouard', 'Manitoba',
  'Nouveau-Brunswick', 'Nouvelle-Écosse', 'Ontario', 'Québec',
  'Saskatchewan', 'Terre-Neuve-et-Labrador',
]

const ETATS_USA = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado',
  'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho',
  'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana',
  'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
  'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York',
  'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
  'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
  'West Virginia', 'Wisconsin', 'Wyoming',
]

// Mode « en construction » : l'inscription est fermée (voir src/lib/enConstruction.ts)
function InscriptionFermee() {
  const t = useT()
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8" style={{ backgroundColor: '#F5F3EE' }}>
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden w-full max-w-md">
        <div className="relative flex flex-col items-center gap-3 py-6 px-4" style={{ backgroundColor: '#1A2535' }}>
          <ChoixLangue className="absolute top-3 right-3" />
          <img src="/logo-yager.png" alt="Yager Group" className="h-16 w-auto max-w-full object-contain" />
          <div className="w-3/5 h-px" style={{ backgroundColor: 'rgba(201,168,76,0.5)' }} />
          <img src="/logo-germain.png" alt={t.commun.famille} className="h-9 w-auto object-contain" />
        </div>
        <div className="p-8 text-center space-y-5">
          <p className="px-3 py-3 rounded-lg text-sm font-bold" style={{ color: '#C62828', backgroundColor: '#FDECEA', border: '1px solid #F5C2C0' }}>
            🚧 {t.connexion.inscriptionFermee}
          </p>
          <p className="text-sm font-medium" style={{ color: '#C62828' }}>{t.connexion.enConstruction}</p>
          <a href="/connexion" className="inline-block text-sm font-medium hover:underline" style={{ color: '#2E86C1' }}>{t.commun.retourConnexion}</a>
        </div>
      </div>
    </div>
  )
}

export default function InscriptionPage() {
  if (EN_CONSTRUCTION) return <InscriptionFermee />
  return <FormulaireInscription />
}

function FormulaireInscription() {
  const [etape, setEtape] = useState(1)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')
  const [leaders, setLeaders] = useState<Leader[]>([])
  const [modalConditions, setModalConditions] = useState(false)
  const router = useRouter()
  const langue = useLangue()
  const t = useT()
  const ti = t.inscription
  const ETAPES = ti.etapes
  const libellePays = (p: string) => ti.paysLibelles[p] ?? p
  const libelleProvince = (p: string) => ti.provincesLibelles[p] ?? p

  const [form, setForm] = useState({
    prenom_1: '', nom_1: '', courriel: '', mot_de_passe: '', telephone: '',
    adresse: '', ville: '', code_postal: '', province: '', pays: 'Canada',
    numero_amway: '', date_inscription_amway: '', leader_id: '',
    prenom_2: '', nom_2: '',
    consentement_communications: false,
    consentement_conditions: false,
    consentement_exactitude: false,
  })

  useEffect(() => {
    fetch('/api/public/leaders')
      .then(r => r.json())
      .then(data => setLeaders(Array.isArray(data) ? data : []))
      .catch(() => setLeaders([]))
  }, [])

  function updatePays(pays: string) {
    setForm(f => ({ ...f, pays, province: '' }))
  }

  function update(champ: string, valeur: string | boolean) {
    setForm(f => ({ ...f, [champ]: valeur }))
  }

  function validerEtape(): boolean {
    setErreur('')
    if (etape === 1) {
      if (!form.prenom_1 || !form.nom_1 || !form.courriel || !form.mot_de_passe || !form.telephone) {
        setErreur(t.commun.remplirTousLesChamps); return false
      }
      if (form.mot_de_passe.length < 8) {
        setErreur(t.commun.motDePasseMin); return false
      }
    }
    if (etape === 2) {
      if (!form.adresse || !form.ville || !form.code_postal || !form.province) {
        setErreur(t.commun.remplirTousLesChamps); return false
      }
    }
    if (etape === 3) {
      if (!form.numero_amway || !form.date_inscription_amway) {
        setErreur(t.commun.remplirTousLesChamps); return false
      }
      if (!form.leader_id) {
        setErreur(ti.erreurLeader); return false
      }
    }
    if (etape === 4) {
      if (!form.consentement_communications || !form.consentement_conditions || !form.consentement_exactitude) {
        setErreur(ti.erreurConsentements); return false
      }
    }
    return true
  }

  async function handleSoumettre() {
    if (!validerEtape()) return
    setChargement(true)

    // L'inscription se fait au complet sur le serveur : vérification des doublons
    // (courriel, # Amway) et création du compte en une seule opération
    const res = await fetch('/api/auth/inscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const resultat = await res.json().catch(() => ({}))

    if (!res.ok) {
      setErreur(resultat.error ?? ti.erreurCreation)
      setChargement(false)
      return
    }

    router.push('/inscription/merci')
  }

  function handleSuivant() {
    if (!validerEtape()) return
    setEtape(e => e + 1)
  }

  function nomLeader(l: Leader) {
    if (l.prenom_2 && l.nom_2) return `${l.prenom_1} ${l.nom_1} & ${l.prenom_2} ${l.nom_2}`
    return `${l.prenom_1} ${l.nom_1}`
  }

  const leaderSelectionne = leaders.find(l => l.id === form.leader_id)

  const inputClass = "w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400"
  const labelClass = "block text-sm font-medium mb-1"

  function renderProvinceField() {
    if (form.pays === 'Canada') {
      return (
        <select className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.province} onChange={e => update('province', e.target.value)}>
          <option value="">{ti.choisirProvince}</option>
          {PROVINCES_CANADA.map(p => <option key={p} value={p}>{libelleProvince(p)}</option>)}
        </select>
      )
    }
    if (form.pays === 'États-Unis') {
      return (
        <select className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.province} onChange={e => update('province', e.target.value)}>
          <option value="">{ti.choisirEtat}</option>
          {ETATS_USA.map(e => <option key={e}>{e}</option>)}
        </select>
      )
    }
    return (
      <input className={inputClass} style={{ borderColor: '#E0E0E0' }} placeholder={ti.placeholderRegion} value={form.province} onChange={e => update('province', e.target.value)} />
    )
  }

  function labelProvince() {
    if (form.pays === 'États-Unis') return ti.etat
    if (form.pays === 'Canada') return ti.province
    return ti.provinceRegion
  }

  return (
    <div className="min-h-screen py-10 px-4" style={{ backgroundColor: '#F5F3EE' }}>
      <div className="max-w-lg mx-auto">

        <div className="flex justify-end mb-2"><ChoixLangue fond="clair" /></div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold" style={{ color: '#1A2535' }}>{ti.titre}</h1>
          <p className="text-sm mt-1" style={{ color: '#666666' }}>{t.commun.marque}</p>
        </div>

        <div className="flex items-center justify-between mb-8">
          {ETAPES.map((nom, i) => (
            <div key={i} className="flex items-center">
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold" style={{ backgroundColor: etape > i + 1 ? '#4CAF7D' : etape === i + 1 ? '#C9A84C' : '#E0E0E0', color: etape >= i + 1 ? 'white' : '#666666' }}>
                  {etape > i + 1 ? '✓' : i + 1}
                </div>
                <span className="text-xs mt-1 hidden sm:block" style={{ color: etape === i + 1 ? '#C9A84C' : '#666666' }}>
                  {nom}
                </span>
              </div>
              {i < ETAPES.length - 1 && (
                <div className="w-12 sm:w-20 h-0.5 mx-1" style={{ backgroundColor: etape > i + 1 ? '#4CAF7D' : '#E0E0E0' }} />
              )}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">

          {etape === 1 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-lg mb-4" style={{ color: '#1A2535' }}>{ti.infosCompte}</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass} style={{ color: '#1A2535' }}>{ti.prenom} *</label>
                  <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.prenom_1} onChange={e => update('prenom_1', e.target.value)} />
                </div>
                <div>
                  <label className={labelClass} style={{ color: '#1A2535' }}>{ti.nom} *</label>
                  <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.nom_1} onChange={e => update('nom_1', e.target.value)} />
                </div>
              </div>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.courriel} *</label>
                <input type="email" className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.courriel} onChange={e => update('courriel', e.target.value)} />
              </div>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.motDePasse}</label>
                <ChampMotDePasse className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.mot_de_passe} onChange={e => update('mot_de_passe', e.target.value)} />
              </div>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.telephone} *</label>
                <input type="tel" className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.telephone} onChange={e => update('telephone', e.target.value)} />
              </div>
            </div>
          )}

          {etape === 2 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-lg mb-4" style={{ color: '#1A2535' }}>{ti.coordonnees}</h2>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.adresse} *</label>
                <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.adresse} onChange={e => update('adresse', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass} style={{ color: '#1A2535' }}>{ti.ville} *</label>
                  <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.ville} onChange={e => update('ville', e.target.value)} />
                </div>
                <div>
                  <label className={labelClass} style={{ color: '#1A2535' }}>{ti.codePostal} *</label>
                  <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.code_postal} onChange={e => update('code_postal', e.target.value)} />
                </div>
              </div>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.pays}</label>
                <select className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.pays} onChange={e => updatePays(e.target.value)}>
                  {['Canada', 'États-Unis', 'France', 'Belgique', 'Suisse', 'Autre'].map(p => <option key={p} value={p}>{libellePays(p)}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{labelProvince()}</label>
                {renderProvinceField()}
              </div>
            </div>
          )}

          {etape === 3 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-lg mb-4" style={{ color: '#1A2535' }}>{ti.infosAmway}</h2>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.numeroPci}</label>
                <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.numero_amway} onChange={e => update('numero_amway', e.target.value)} />
              </div>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.dateInscriptionAmway}</label>
                <input type="date" className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.date_inscription_amway} onChange={e => update('date_inscription_amway', e.target.value)} />
              </div>
              <div>
                <label className={labelClass} style={{ color: '#1A2535' }}>{ti.votreLeader}</label>
                <select className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.leader_id} onChange={e => update('leader_id', e.target.value)}>
                  <option value="">{ti.choisirLeader}</option>
                  {leaders.map(l => (
                    <option key={l.id} value={l.id}>{nomLeader(l)}</option>
                  ))}
                </select>
              </div>
              <div className="border-t pt-4 mt-4" style={{ borderColor: '#E0E0E0' }}>
                <p className="font-medium text-sm mb-3" style={{ color: '#1A2535' }}>{ti.coPciOptionnel}</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass} style={{ color: '#666666' }}>{ti.prenom}</label>
                    <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.prenom_2} onChange={e => update('prenom_2', e.target.value)} />
                  </div>
                  <div>
                    <label className={labelClass} style={{ color: '#666666' }}>{ti.nom}</label>
                    <input className={inputClass} style={{ borderColor: '#E0E0E0' }} value={form.nom_2} onChange={e => update('nom_2', e.target.value)} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {etape === 4 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-lg mb-4" style={{ color: '#1A2535' }}>{ti.confirmation}</h2>
              <div className="rounded-lg p-4 text-sm space-y-2" style={{ backgroundColor: '#F5F3EE' }}>
                <p><strong>{ti.resumeNom}</strong> {form.prenom_1} {form.nom_1}</p>
                {form.prenom_2 && <p><strong>{ti.resumeCoPci}</strong> {form.prenom_2} {form.nom_2}</p>}
                <p><strong>{ti.resumeCourriel}</strong> {form.courriel}</p>
                <p><strong>{ti.resumeTelephone}</strong> {form.telephone}</p>
                <p><strong>{ti.resumeAdresse}</strong> {form.adresse}</p>
                <p><strong>{ti.resumeVille}</strong> {form.ville}, {libelleProvince(form.province)}, {libellePays(form.pays)}</p>
                <p><strong>{ti.resumeCodePostal}</strong> {form.code_postal}</p>
                <p><strong>{ti.resumeNumero}</strong> {form.numero_amway}</p>
                <p><strong>{ti.resumeDateAmway}</strong> {form.date_inscription_amway ? new Date(form.date_inscription_amway + 'T12:00:00').toLocaleDateString(langue === 'en' ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</p>
                {leaderSelectionne && <p><strong>{ti.resumeLeader}</strong> {nomLeader(leaderSelectionne)}</p>}
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1 flex-shrink-0" checked={form.consentement_communications} onChange={e => update('consentement_communications', e.target.checked)} />
                  <span className="text-sm" style={{ color: '#1A2535' }}>
                    {ti.consentementCommunications}
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1 flex-shrink-0" checked={form.consentement_conditions} onChange={e => update('consentement_conditions', e.target.checked)} />
                  <span className="text-sm" style={{ color: '#1A2535' }}>
                    {ti.consentementConditionsAvant}{' '}
                    <button type="button" onClick={() => setModalConditions(true)} className="underline font-medium" style={{ color: '#C9A84C' }}>
                      {ti.consentementConditionsLien}
                    </button>
                    {ti.consentementConditionsApres === '.' ? '.' : ` ${ti.consentementConditionsApres}`}
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1 flex-shrink-0" checked={form.consentement_exactitude} onChange={e => update('consentement_exactitude', e.target.checked)} />
                  <span className="text-sm" style={{ color: '#1A2535' }}>
                    {ti.consentementExactitude}
                  </span>
                </label>
              </div>
            </div>
          )}

          {erreur && (
            <p className="text-sm mt-4 text-center" style={{ color: '#E57373' }}>{erreur}</p>
          )}

          <div className="flex justify-between mt-6">
            {etape > 1 ? (
              <button onClick={() => setEtape(e => e - 1)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ color: '#666666', backgroundColor: '#F5F3EE' }}>
                {ti.retour}
              </button>
            ) : (
              <a href="/connexion" className="px-4 py-2 rounded-lg text-sm font-medium" style={{ color: '#666666' }}>
                {ti.dejaCompte}
              </a>
            )}
            {etape < 4 ? (
              <button onClick={handleSuivant} className="px-6 py-2 rounded-lg text-sm font-medium text-white" style={{ backgroundColor: '#C9A84C' }}>
                {ti.suivant}
              </button>
            ) : (
              <button onClick={handleSoumettre} disabled={chargement} className="px-6 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#4CAF7D' }}>
                {chargement ? t.commun.envoi : ti.creerMonCompte}
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Modale conditions d'utilisation */}
      {modalConditions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col">

            {/* En-tête fixe */}
            <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0" style={{ borderColor: '#E0E0E0' }}>
              <h2 className="text-lg font-bold" style={{ color: '#1A2535' }}>{t.conditions.titre}</h2>
              <button onClick={() => setModalConditions(false)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">✕</button>
            </div>

            {/* Contenu défilable */}
            <div className="overflow-y-auto px-6 py-4 flex-1 text-sm leading-relaxed space-y-6" style={{ color: '#1A2535' }}>

              <p className="text-xs" style={{ color: '#999999' }}>{t.conditions.miseAJour}</p>

              <TexteConditions langue={langue} />

              <p className="text-xs text-center pt-2" style={{ color: '#999999' }}>
                {t.conditions.droits}
              </p>
            </div>

            {/* Pied fixe */}
            <div className="px-6 py-4 border-t flex-shrink-0" style={{ borderColor: '#E0E0E0' }}>
              <button
                onClick={() => { setModalConditions(false); update('consentement_conditions', true) }}
                className="w-full py-2.5 rounded-lg text-sm font-medium text-white"
                style={{ backgroundColor: '#C9A84C' }}
              >
                {ti.accepterConditions}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
