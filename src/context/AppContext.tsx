import React, { createContext, useContext, useState } from 'react'
import { LibraryFilters, ConstructorState, Entry } from '../types'
import { ALL_ENTRIES } from '../utils/helpers'

interface AppContextType {
  modalEntryId: string | null
  openModal: (id: string) => void
  closeModal: () => void
  libraryFilters: LibraryFilters
  setLibraryFilters: React.Dispatch<React.SetStateAction<LibraryFilters>>
  constructorState: ConstructorState
  setConstructorState: React.Dispatch<React.SetStateAction<ConstructorState>>
}

const defaultLibraryFilters: LibraryFilters = {
  search: '',
  type: 'all',
  trope: 'all',
  heroArch: 'all',
  heroineArch: 'all',
  audience: 'all',
}

const defaultConstructorState: ConstructorState = {
  hero: null,
  heroine: null,
  heroCharacterId: null,
  heroineCharacterId: null,
  trope: null,
  setting: null,
  customSetting: '',
  referenceId: null,
  showBriefing: false,
  heroAllies: [],
  heroAntagonists: [],
  heroineAllies: [],
  heroineAntagonists: [],
  soul: {
    paradox: '',
    audiencePain: '',
    lovableHero: '',
    trueTheme: '',
    characterLie: '',
    loveCost: '',
    memorableScene: '',
    uvp: '',
    targetAudience: '',
    comps: '',
    whyNow: '',
    pilotHook: '',
  },
}

const AppContext = createContext<AppContextType>({
  modalEntryId: null,
  openModal: () => {},
  closeModal: () => {},
  libraryFilters: defaultLibraryFilters,
  setLibraryFilters: () => {},
  constructorState: defaultConstructorState,
  setConstructorState: () => {},
})

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [modalEntryId, setModalEntryId] = useState<string | null>(null)
  const [libraryFilters, setLibraryFilters] = useState<LibraryFilters>(defaultLibraryFilters)
  const [constructorState, setConstructorState] = useState<ConstructorState>(defaultConstructorState)

  const openModal = (id: string) => {
    setModalEntryId(id)
    document.body.style.overflow = 'hidden'
  }

  const closeModal = () => {
    setModalEntryId(null)
    document.body.style.overflow = ''
  }

  return (
    <AppContext.Provider value={{
      modalEntryId,
      openModal,
      closeModal,
      libraryFilters,
      setLibraryFilters,
      constructorState,
      setConstructorState,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useAppContext() {
  return useContext(AppContext)
}

/** Returns all entries. Kept as a hook for future extensibility. */
export function useAllEntries(): Entry[] {
  return ALL_ENTRIES
}
