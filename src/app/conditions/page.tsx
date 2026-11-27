import TexteConditions from '@/components/TexteConditions'
import ChoixLangue from '@/components/ChoixLangue'
import { getLangue } from '@/i18n/serveur'
import { dict } from '@/i18n'

export default async function ConditionsPage() {
  const langue = await getLangue()
  const t = dict(langue)
  return (
    <div className="min-h-screen py-12 px-4" style={{ backgroundColor: '#F5F3EE' }}>
      <div className="max-w-3xl mx-auto">

        <div className="flex justify-end mb-4"><ChoixLangue fond="clair" /></div>

        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold mb-2" style={{ color: '#1A2535' }}>
            {t.conditions.titre}
          </h1>
          <p className="text-sm" style={{ color: '#666666' }}>
            {t.conditions.miseAJour}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8 space-y-8 text-sm leading-relaxed" style={{ color: '#1A2535' }}>

          <TexteConditions langue={langue} grand />

          <div className="border-t pt-6 mt-6 text-center" style={{ borderColor: '#E0E0E0' }}>
            <p className="text-xs" style={{ color: '#999999' }}>
              {t.conditions.droits}<br />
              {t.conditions.exclusive}
            </p>
          </div>

        </div>

        <div className="text-center mt-6">
          <a href="/inscription" className="text-sm font-medium" style={{ color: '#C9A84C' }}>
            {t.conditions.retourInscription}
          </a>
        </div>

      </div>
    </div>
  )
}
