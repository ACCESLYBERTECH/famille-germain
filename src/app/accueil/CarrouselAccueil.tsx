'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useT } from '@/i18n/client'

interface CarrouselImage {
  id: string
  url: string
  ordre: number
  lien: string | null
  texte_bouton?: string | null
}

interface Props {
  photoLeader: { url: string; nom: string; estCouple?: boolean } | null
  images: CarrouselImage[]
  prenom: string
}

export default function CarrouselAccueil({ photoLeader, images, prenom }: Props) {
  const [indexActif, setIndexActif] = useState(0)
  const [enPause, setEnPause] = useState(false)
  const router = useRouter()
  const t = useT()

  const slides: { url: string; legende?: string; estLeader?: boolean; lien?: string | null; texteBouton?: string | null }[] = []

  // Diapo « Votre leader » seulement s'il y a un leader à montrer (sinon on commence avec les images de l'admin)
  if (photoLeader) {
    slides.push({ url: photoLeader.url, legende: photoLeader.nom, estLeader: true, lien: null })
  }

  images.forEach(img => slides.push({ url: img.url, lien: img.lien, texteBouton: img.texte_bouton }))

  const total = slides.length

  const precedent = useCallback(() => {
    setIndexActif(i => (i - 1 + total) % total)
  }, [total])

  const suivant = useCallback(() => {
    setIndexActif(i => (i + 1) % total)
  }, [total])

  useEffect(() => {
    if (total <= 1 || enPause) return
    const timer = setInterval(suivant, 5000)
    return () => clearInterval(timer)
  }, [suivant, total, enPause])

  if (total === 0) return null

  const slide = slides[indexActif]
  const estSlideLeader = slide.estLeader && photoLeader !== null

  function handleClickSlide() {
    if (!slide.lien) return
    if (slide.lien.startsWith('http')) {
      window.open(slide.lien, '_blank')
    } else {
      router.push(slide.lien)
    }
  }

  return (
    <div className="w-full">

      {/* Carrousel principal */}
      <div
        className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg"
        style={{
          backgroundColor: '#1A2535',
          cursor: slide.lien ? 'pointer' : 'default',
        }}
        onClick={handleClickSlide}
      >
        {estSlideLeader ? (
          // Même format 16:9 que les autres images (le carrousel ne change jamais de hauteur) : photo à gauche, nom à droite
          <div className="flex flex-row h-full">
            <div className="w-1/2 h-full relative">
              <img src={slide.url} alt={slide.legende} className="w-full h-full object-cover object-top" />
            </div>
            <div className="w-1/2 h-full flex flex-col justify-center pl-3 pr-12 pb-6 sm:px-10 sm:pb-0" style={{ backgroundColor: '#1A2535' }}>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 sm:mb-3" style={{ color: '#C9A84C' }}>
                {photoLeader?.estCouple ? t.accueil.vosLeaders : t.accueil.votreLeader}
              </p>
              <p className="text-sm sm:text-3xl font-bold text-white sm:mb-4 leading-tight">{slide.legende}</p>
              <div className="hidden sm:block w-12 h-0.5 mb-4" style={{ backgroundColor: '#C9A84C' }}></div>
              <p className="hidden sm:block text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>{t.commun.marque}</p>
            </div>
          </div>
        ) : (
          <img key={indexActif} src={slide.url} alt={t.commun.diapo(indexActif + 1)} className="w-full h-full object-contain" />
        )}

        {/* Bouton d'appel choisi par l'admin, sinon petit indicateur de lien */}
        {slide.lien && !estSlideLeader && (slide.texteBouton ? (
          <div className="hidden sm:block absolute bottom-5 right-5 px-5 py-2.5 rounded-xl text-base font-bold shadow-lg transition-transform hover:scale-105" style={{ backgroundColor: '#C9A84C', color: '#1A2535' }}>
            {slide.texteBouton} →
          </div>
        ) : (
          <div className="absolute top-3 right-3 px-2 py-1 rounded-lg text-xs font-medium text-white" style={{ backgroundColor: 'rgba(26,37,53,0.7)' }}>
            🔗 Cliquer pour ouvrir
          </div>
        ))}

        {/* Flèches navigation */}
        {total > 1 && (
          <>
            <button onClick={e => { e.stopPropagation(); precedent() }} className={`absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold transition-all hover:scale-110 text-xl`} style={{ backgroundColor: 'rgba(26,37,53,0.6)' }}>‹</button>
            <button onClick={e => { e.stopPropagation(); suivant() }} className={`absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold transition-all hover:scale-110 text-xl`} style={{ backgroundColor: 'rgba(26,37,53,0.6)' }}>›</button>
          </>
        )}

        {/* Bouton Pause/Play + indicateurs en bas */}
        {total > 1 && (
          <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-3">

            {/* Bouton Pause/Play */}
            <button
              onClick={e => { e.stopPropagation(); setEnPause(p => !p) }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white transition-all hover:scale-110"
              style={{ backgroundColor: 'rgba(26,37,53,0.7)' }}
              title={enPause ? t.commun.reprendre : t.commun.pause}
            >
              {enPause ? '▶' : '⏸'}
            </button>

            {/* Indicateurs de position */}
            <div className="flex gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={e => { e.stopPropagation(); setIndexActif(i) }}
                  className="rounded-full transition-all"
                  style={{
                    width: i === indexActif ? '20px' : '8px',
                    height: '8px',
                    backgroundColor: i === indexActif ? '#C9A84C' : 'rgba(255,255,255,0.5)',
                  }}
                />
              ))}
            </div>

          </div>
        )}
      </div>

      {/* Cellulaire : le bouton passe sous l'image (trop petite pour le mettre par-dessus).
          L'espace est toujours réservé pour que rien ne bouge d'une image à l'autre. */}
      {slides.some(s => s.lien && s.texteBouton) && (
        <div className="sm:hidden mt-3 h-12">
          {slide.lien && !estSlideLeader && slide.texteBouton && (
            <button onClick={handleClickSlide} className="w-full h-full px-4 rounded-xl text-base font-bold shadow" style={{ backgroundColor: '#C9A84C', color: '#1A2535' }}>
              {slide.texteBouton} →
            </button>
          )}
        </div>
      )}

      {/* Miniatures */}
      {total > 1 && (
        <div className="flex gap-3 mt-4 overflow-x-auto pb-2">
          {slides.map((s, i) => (
            <button key={i} onClick={() => setIndexActif(i)} className="flex-shrink-0 rounded-xl overflow-hidden transition-all relative" style={{ width: '100px', height: '60px', border: i === indexActif ? '2px solid #C9A84C' : '2px solid transparent', opacity: i === indexActif ? 1 : 0.6 }}>
              <img src={s.url} alt={t.commun.miniature(i + 1)} className="w-full h-full object-cover object-top" />
              {s.lien && (
                <div className="absolute bottom-0 right-0 w-4 h-4 flex items-center justify-center rounded-tl-lg text-xs" style={{ backgroundColor: '#2E86C1', color: 'white' }}>🔗</div>
              )}
            </button>
          ))}
        </div>
      )}

    </div>
  )
}