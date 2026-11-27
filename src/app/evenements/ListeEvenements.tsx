'use client'

import { useState, useEffect } from 'react'
import type { Compte, Evenement, EvenementPalier } from '@/lib/types'
import { maintenantQuebec } from '@/lib/heureQuebec'
import { useLangue, useT } from '@/i18n/client'
import { texteLangue, type Langue } from '@/i18n'
import { dateLongue, heure as heureLangue, formatArgent } from '@/i18n/format'

interface BilletPCI {
  id: string
  evenement_id: string
  nom_pci: string
  est_sans_frais: boolean
}

interface BanquetAchete {
  banquet_id: string
  nom_pci: string
  billet_id: string
}

interface Props {
  evenements: Evenement[]
  compte: Compte
  billetsPCI: BilletPCI[]
  banquetsAchetes: BanquetAchete[]
}

// Prix en vigueur + date où il augmente (= fin du palier actuel, s'il y a un palier après)
function getPrixActuel(paliers: EvenementPalier[]): { prix: number; finPalier?: string } {
  if (!paliers || paliers.length === 0) return { prix: 0 }
  const maintenant = maintenantQuebec()
  const paliersTriés = [...paliers].sort((a, b) => a.ordre - b.ordre)
  const palierActuel = paliersTriés.find(p => new Date(p.date_fin) > maintenant)
  if (!palierActuel) return { prix: paliersTriés[paliersTriés.length - 1].prix }
  const indexActuel = paliersTriés.indexOf(palierActuel)
  const prochainPalier = paliersTriés[indexActuel + 1]
  return { prix: palierActuel.prix, finPalier: prochainPalier ? palierActuel.date_fin : undefined }
}

function estSansFrais(compte: Compte, evenement: Evenement): boolean {
  if (!compte.periode_sf_fin) return false
  const dateEvenement = new Date(evenement.date_debut)
  const finSF = new Date(compte.periode_sf_fin)
  return dateEvenement <= finSF
}

function formatDate(dateStr: string, langue: Langue): string {
  return dateLongue(dateStr.split('T')[0], langue)
}

function formatDateCourte(dateStr: string, langue: Langue): string {
  return dateLongue(dateStr.split('T')[0], langue, false)
}

// Heure telle qu'entrée (heure du Québec) : « 19 h 30 (HE) » · « 7:30 PM (ET) »
function formatHeure(dateStr: string, langue: Langue, suffixe: string): string {
  return `${heureLangue(dateStr.replace('Z', '').split('+')[0], langue)} (${suffixe})`
}

// « Prix augmente le mardi 24 novembre 2026 à 0 h 01 » · « Tuesday, November 24, 2026 at 12:01 AM »
function dateHeurePalier(dateStr: string, langue: Langue): string {
  const propre = dateStr.replace('Z', '').split('+')[0]
  return `${dateLongue(propre, langue)} ${langue === 'en' ? 'at' : 'à'} ${heureLangue(propre, langue)}`
}

function memeJour(date1: string, date2: string): boolean {
  return date1.split('T')[0] === date2.split('T')[0]
}

function joursAvantEvenement(dateStr: string): number {
  const aujourd_hui = new Date()
  aujourd_hui.setHours(0, 0, 0, 0)
  const [datePart] = dateStr.split('T')
  const [year, month, day] = datePart.split('-').map(Number)
  const dateEv = new Date(year, month - 1, day)
  const diff = dateEv.getTime() - aujourd_hui.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function joursRestantsSF(dateStr: string): number {
  const aujourd_hui = new Date()
  aujourd_hui.setHours(0, 0, 0, 0)
  const [datePart] = dateStr.split('T')
  const [year, month, day] = datePart.split('-').map(Number)
  const dateFin = new Date(year, month - 1, day)
  const diff = dateFin.getTime() - aujourd_hui.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

const LONGUEUR_MAX = 200

function CarteEvenement({ ev, compte, billetsPCI, banquetsAchetes, enAvant = false }: {
  ev: Evenement
  compte: Compte
  billetsPCI: BilletPCI[]
  banquetsAchetes: BanquetAchete[]
  enAvant?: boolean
}) {
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)
  const langue = useLangue()
  const t = useT()
  const te = t.evenements
  const nom = texteLangue(langue, ev.nom, (ev as any).nom_en)
  const description = texteLangue(langue, ev.description, (ev as any).description_en)
  const sf = estSansFrais(compte, ev)
  const { prix, finPalier } = getPrixActuel(ev.paliers ?? [])
  const urlAchat = '/evenements/achat?evenement_id=' + ev.id
  const memeJourEv = memeJour(ev.date_debut, ev.date_fin)
  const jours = joursAvantEvenement(ev.date_debut)
  const descriptionLongue = description.length > LONGUEUR_MAX

  // Banquet associé à cet événement
  const banquet = (ev as any).banquet?.[0] ?? null

  // Billets sans frais de ce PCI pour cet événement
  const billetsSFPourCetEv = billetsPCI.filter(b => b.evenement_id === ev.id && b.est_sans_frais)

  // Pour chaque billet SF, vérifier si le banquet est acheté
  const banquetDisponible = ev.a_banquet && banquet && billetsSFPourCetEv.length > 0

  return (
    <div className="rounded-2xl shadow-lg overflow-hidden transition-shadow" style={{ border: enAvant ? '3px solid #C9A84C' : '1px solid #E0E0E0', boxShadow: enAvant ? '0 0 0 6px rgba(201,168,76,0.25)' : undefined }}>

      {/* En-tête navy */}
      <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-3" style={{ backgroundColor: '#1A2535' }}>
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-lg sm:text-xl font-bold text-white w-full sm:w-auto">{nom}</h2>
          {ev.acces === 'leadership' && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: '#C9A84C', color: '#1A2535' }}>{te.leadership}</span>
          )}
          {ev.a_billets && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase" style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: '#C9A84C' }}>
              {memeJourEv ? te.session : te.congres}
            </span>
          )}
          {!ev.a_billets && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase" style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: '#4CAF7D' }}>{te.informatif}</span>
          )}
          {ev.a_banquet && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase" style={{ backgroundColor: 'rgba(201,168,76,0.3)', color: '#C9A84C' }}>{te.banquet}</span>
          )}
        </div>

        {jours > 0 && (
          <div className="text-right flex-shrink-0">
            <p className="text-2xl font-bold" style={{ color: '#C9A84C' }}>{jours}</p>
            <p className="text-xs text-white opacity-70">{te.jour(jours)}</p>
          </div>
        )}
        {jours === 0 && (
          <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: '#4CAF7D', color: 'white' }}>{te.aujourdhui}</span>
        )}
        {jours < 0 && (
          <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.5)' }}>{te.termine}</span>
        )}
      </div>

      {/* Corps */}
      <div className="bg-white px-4 sm:px-6 py-4">

        {/* Prix / Sans frais + Bouton billet */}
        {ev.a_billets && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 pb-4" style={{ borderBottom: '1px solid #F0F0F0' }}>
            <div>
              {sf ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap" style={{ backgroundColor: '#E8F5E9', color: '#4CAF7D' }}>{te.sansFraisBadge}</span>
                  <span className="text-xs" style={{ color: '#999' }}>{te.inclusAdhesion}</span>
                </div>
              ) : (
                <div>
                  <p className="text-3xl font-bold whitespace-nowrap" style={{ color: '#1A2535' }}>{prix === 0 ? te.sansFrais : formatArgent(prix, langue)}</p>
                  {finPalier && (
                    <p className="text-xs mt-1 font-medium" style={{ color: '#E57373' }}>{te.prixAugmente(dateHeurePalier(finPalier, langue))}</p>
                  )}
                </div>
              )}
            </div>
            <a href={urlAchat} className="block w-full sm:w-auto text-center whitespace-nowrap px-8 py-3 rounded-xl text-white font-bold text-base sm:text-sm transition-opacity hover:opacity-90" style={{ backgroundColor: sf ? '#4CAF7D' : '#C9A84C' }}>
              {sf ? te.obtenirBillet : te.acheterBillet}
            </a>
          </div>
        )}

        {/* Section banquet — visible seulement si l'événement a un banquet ET le PCI a un billet SF */}
        {banquetDisponible && (
          <div className="mb-4 pb-4 rounded-xl p-4" style={{ backgroundColor: '#FFFBF0', border: '1px solid #F0E0A0' }}>
            <p className="text-sm font-bold mb-3" style={{ color: '#1A2535' }}>🍽️ {texteLangue(langue, banquet.nom, banquet.nom_en)}</p>
            <div className="space-y-2">
              {billetsSFPourCetEv.map(billet => {
                const banquetAchete = banquetsAchetes.find(b => b.billet_id === billet.id)
                return (
                  <div key={billet.id} className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <p className="text-sm font-medium" style={{ color: '#1A2535' }}>{billet.nom_pci}</p>
                      {banquetAchete ? (
                        <span className="text-xs font-bold" style={{ color: '#4CAF7D' }}>{te.banquetConfirme}</span>
                      ) : (
                        <span className="text-xs" style={{ color: '#999' }}>{formatArgent(banquet.prix, langue)} {te.taxesEtFrais}</span>
                      )}
                    </div>
                    {banquetAchete ? (
                      <span className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: '#E8F5E9', color: '#4CAF7D' }}>{te.achete}</span>
                    ) : (
                      <a href={`/evenements/achat-banquet?banquet_id=${banquet.id}&billet_id=${billet.id}`} className="px-4 py-2 rounded-lg text-white text-xs font-bold whitespace-nowrap transition-opacity hover:opacity-90" style={{ backgroundColor: '#C9A84C' }}>
                        {te.acheterBanquet}
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Date et heure */}
        <div className="space-y-1.5 mb-3">
          {memeJourEv ? (
            <>
              <p className="text-sm font-medium" style={{ color: '#1A2535' }}>📅 {formatDate(ev.date_debut, langue)}</p>
              <p className="text-sm" style={{ color: '#666666' }}>🕐 {formatHeure(ev.date_debut, langue, te.heureEst)} → {formatHeure(ev.date_fin, langue, te.heureEst)}</p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium" style={{ color: '#1A2535' }}>📅 {formatDate(ev.date_debut, langue)} — {formatHeure(ev.date_debut, langue, te.heureEst)}</p>
              <p className="text-sm" style={{ color: '#666666' }}>{'   → '}{formatDate(ev.date_fin, langue)} — {formatHeure(ev.date_fin, langue, te.heureEst)}</p>
            </>
          )}
          {ev.lieu && <p className="text-sm" style={{ color: '#666666' }}>📍 {ev.lieu}</p>}
          {ev.villes && ev.villes.length > 0 && (
            <p className="text-sm" style={{ color: '#666666' }}>🏙️ {ev.villes.map(v => v.nom_ville).join(' · ')}</p>
          )}
        </div>

        {/* Description avec Voir plus / Voir moins */}
        {description && (
          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #F0F0F0' }}>
            <div className="rounded-xl p-4 text-sm whitespace-pre-line leading-relaxed" style={{ backgroundColor: '#F8F7F4', color: '#555555' }}>
              {descriptionLongue && !descriptionExpanded
                ? description.substring(0, LONGUEUR_MAX) + '...'
                : description
              }
            </div>
            {descriptionLongue && (
              <button onClick={() => setDescriptionExpanded(!descriptionExpanded)} className="mt-2 text-xs font-medium transition-colors hover:opacity-70" style={{ color: '#C9A84C' }}>
                {descriptionExpanded ? te.voirMoins : te.voirPlus}
              </button>
            )}
          </div>
        )}

        {!ev.a_billets && (
          <p className="text-sm mt-2 italic" style={{ color: '#999999' }}>{te.aucunBilletRequis}</p>
        )}

      </div>
    </div>
  )
}

export default function ListeEvenements({ evenements, compte, billetsPCI, banquetsAchetes }: Props) {
  const langue = useLangue()
  const te = useT().evenements
  // Arrivée depuis une image du carrousel (/evenements#ev-<id>) : on descend jusqu'à la carte et on la met en évidence
  const [evenementCible, setEvenementCible] = useState<string | null>(null)
  useEffect(() => {
    const id = window.location.hash.startsWith('#ev-') ? window.location.hash.slice(4) : null
    if (!id) return
    setEvenementCible(id)
    const t = setTimeout(() => document.getElementById(`ev-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [])

  if (evenements.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow p-8 text-center" style={{ color: '#666666' }}>
        {te.aucunEvenement}
      </div>
    )
  }

  const aujourd_hui = new Date()
  aujourd_hui.setHours(0, 0, 0, 0)
  const aUneSF = !!compte.periode_sf_fin
  const finSF = aUneSF ? new Date(compte.periode_sf_fin!.split('T')[0]) : null
  const sfActive = finSF ? finSF >= aujourd_hui : false
  const joursRestants = finSF ? joursRestantsSF(compte.periode_sf_fin!) : 0
  const expirationProche = joursRestants > 0 && joursRestants <= 30

  return (
    <div>
      {/* Bandeau sans frais actif */}
      {sfActive && (
        <div className="rounded-2xl px-4 sm:px-5 py-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" style={{ backgroundColor: expirationProche ? '#FFF8E1' : '#E8F5E9', border: `1px solid ${expirationProche ? '#FFE082' : '#A5D6A7'}` }}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">✅</span>
            <div>
              <p className="font-bold text-sm" style={{ color: expirationProche ? '#F57F17' : '#2E7D32' }}>
                {te.programmeSfActif}
              </p>
              <p className="text-xs mt-0.5" style={{ color: expirationProche ? '#F57F17' : '#388E3C' }}>
                {te.valideJusquau} <strong>{formatDateCourte(compte.periode_sf_fin!, langue)}</strong>
                {expirationProche && te.resteJours(joursRestants)}
              </p>
            </div>
          </div>
          <span className="self-start sm:self-auto text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap" style={{ backgroundColor: expirationProche ? '#FFE082' : '#C8E6C9', color: expirationProche ? '#F57F17' : '#2E7D32' }}>
            {te.joursRestants(joursRestants)}
          </span>
        </div>
      )}

      <div className="grid gap-6">
        {evenements.map(ev => (
          <div key={ev.id} id={`ev-${ev.id}`} className="scroll-mt-24 sm:scroll-mt-28">
            <CarteEvenement ev={ev} compte={compte} billetsPCI={billetsPCI} banquetsAchetes={banquetsAchetes} enAvant={ev.id === evenementCible} />
          </div>
        ))}
      </div>
    </div>
  )
}