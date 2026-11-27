'use client'

import { createContext, useContext } from 'react'
import { dict } from './index'
import { LANGUE_DEFAUT, type Langue } from './types'

const LangueContext = createContext<Langue>(LANGUE_DEFAUT)

export function LangueProvider({ langue, children }: { langue: Langue; children: React.ReactNode }) {
  return <LangueContext.Provider value={langue}>{children}</LangueContext.Provider>
}

export function useLangue(): Langue {
  return useContext(LangueContext)
}

export function useT() {
  return dict(useContext(LangueContext))
}
