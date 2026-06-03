import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useAppContext, useAllEntries } from '../../context/AppContext'
import {
  countByField, getMatches, getSubclassCounts,
  getEntriesForArchetype, getEntriesForSubclass
} from '../../utils/helpers'
import { HERO_ARCHETYPES, HEROINE_ARCHETYPES } from '../../data/taxonomy'
import { HERO_PROFILES, HEROINE_PROFILES } from '../../data/characterProfiles'
import { getCharactersByArchetype, getCharactersByAllyTag, getCharactersByAntagonistTag } from '../../data/characterCards'
import { ANTAGONIST_ARCHETYPES, ALLY_ARCHETYPES } from '../../data/antagonistAllyArchetypes'
import { Archetype } from '../../types'
import styles from './Archetypes.module.css'

type TabType = 'heroes' | 'heroines' | 'antagonists' | 'allies'

export default function Archetypes() {
  const { tab = 'heroes', id: expandedId } = useParams()
  const navigate = useNavigate()
  const { openModal } = useAppContext()
  const [expandedSubclasses, setExpandedSubclasses] = useState<Set<string>>(new Set())
  const [expandedSpeech, setExpandedSpeech] = useState<Set<string>>(new Set())
  const expandedRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (expandedId && expandedRef.current) {
      const top = expandedRef.current.getBoundingClientRect().top + window.scrollY - 80
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }, [expandedId])

  const currentTab = tab as TabType
  const isHeroes = currentTab === 'heroes'
  const isHeroines = currentTab === 'heroines'
  const isAntagonists = currentTab === 'antagonists'
  const isAllies = currentTab === 'allies'
  const isClassic = isHeroes || isHeroines

  const archetypes: Record<string, Archetype> = isHeroes
    ? (HERO_ARCHETYPES as unknown as Record<string, Archetype>)
    : isHeroines
    ? (HEROINE_ARCHETYPES as unknown as Record<string, Archetype>)
    : isAntagonists
    ? ANTAGONIST_ARCHETYPES
    : ALLY_ARCHETYPES

  const matchArchetypes: Record<string, Archetype> = isHeroes
    ? (HEROINE_ARCHETYPES as unknown as Record<string, Archetype>)
    : (HERO_ARCHETYPES as unknown as Record<string, Archetype>)
  const matchTab = isHeroes ? 'heroines' : 'heroes'

  const allEntries = useAllEntries()
  const counts = isHeroes ? countByField('heroArchetype', allEntries) : isHeroines ? countByField('heroineArchetype', allEntries) : {}

  const toggleSubclass = (key: string) => {
    setExpandedSubclasses(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const toggleSpeech = (key: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setExpandedSpeech(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="fade-in">
      <div className="section-header">
        <h1 className="section-title">Архетипи</h1>
        <p className="section-subtitle">Класифікація персонажів романтичного жанру</p>
        <p className="page-desc">
          Архетип — це стійка психологічна роль, яку читач упізнає ще з перших сцен. Перемикайтесь між вкладками, клікайте на картку — відкриється розгорнутий опис, ключові риси характеру, манера мови, підкласи та реальні приклади творів.
        </p>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${isHeroes ? styles.active : ''}`}
          onClick={() => navigate('/archetypes/heroes')}
        >
          Герої
        </button>
        <button
          className={`${styles.tab} ${isHeroines ? styles.active : ''}`}
          onClick={() => navigate('/archetypes/heroines')}
        >
          Героїні
        </button>
        <button
          className={`${styles.tab} ${isAntagonists ? styles.active : ''}`}
          onClick={() => navigate('/archetypes/antagonists')}
        >
          Антагоністи
        </button>
        <button
          className={`${styles.tab} ${isAllies ? styles.active : ''}`}
          onClick={() => navigate('/archetypes/allies')}
        >
          Союзники
        </button>
      </div>

      <div className={styles.archGrid}>
        {Object.entries(archetypes).map(([id, arch]) => {
          const count = isClassic ? (counts[id] || 0) : 0
          const isExpanded = expandedId === id
          const matches = isClassic ? getMatches(id, isHeroes, allEntries) : []
          const topMatches = matches.slice(0, 3)

          if (isExpanded) {
            const subCounts = isClassic ? getSubclassCounts(id, isHeroes, allEntries) : {}
            const entries = isClassic ? getEntriesForArchetype(id, isHeroes, allEntries).slice(0, 12) : []
            const profile = isClassic ? (isHeroes ? HERO_PROFILES : HEROINE_PROFILES)[id] : undefined

            const taggedChars = isAntagonists
              ? getCharactersByAntagonistTag(id)
              : isAllies
              ? getCharactersByAllyTag(id)
              : []

            return (
              <div key={id} ref={expandedRef} className={`${styles.archCard} ${styles.expanded}`}>
                <Link to={`/archetypes/${currentTab}`} className="back-btn">← Назад</Link>

                <div className={styles.archCardHeader}>
                  <span className={styles.archIcon}>{arch.icon}</span>
                  <span className={styles.archName}>{arch.name}</span>
                  {isClassic && <span className={styles.archCount}>{count} творів</span>}
                </div>
                <p className={styles.archDesc}>{arch.description}</p>

                <div className={styles.archExpanded}>
                  {isClassic && (
                    <div className="arch-section">
                      <div className="arch-section-title">Найчастіше поєднується з</div>
                      <div className={styles.matchGrid}>
                        {matches.length === 0 && <span className={styles.traitTag}>Немає даних</span>}
                        {matches.map(([mId, mCount]) => {
                          const m = matchArchetypes[mId]
                          if (!m) return null
                          const pct = count > 0 ? Math.round(mCount / count * 100) : 0
                          return (
                            <Link key={mId} className={styles.matchCard} to={`/archetypes/${matchTab}/${mId}`}>
                              {m.icon} {m.name}
                              <span className={styles.matchCount}>{pct}%</span>
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  <div className="arch-section">
                    <div className="arch-section-title">Ключові риси</div>
                    <div className={styles.traitsList}>
                      {arch.traits.map(t => <span key={t} className={styles.traitTag}>{t}</span>)}
                    </div>
                  </div>

                  {profile && (
                    <>
                      <div className="arch-section">
                        <div className="arch-section-title">Психологічний профіль</div>
                        <div className={styles.profileGrid}>
                          <div className={`${styles.profileCard} ${styles.profileWound}`}>
                            <div className={styles.profileLabel}>🩹 Рана</div>
                            <p className={styles.profileText}>{profile.wound}</p>
                          </div>
                          <div className={`${styles.profileCard} ${styles.profileDesire}`}>
                            <div className={styles.profileLabel}>🌟 Бажання</div>
                            <p className={styles.profileText}>{profile.desire}</p>
                          </div>
                          <div className={`${styles.profileCard} ${styles.profileFear}`}>
                            <div className={styles.profileLabel}>🌑 Страх</div>
                            <p className={styles.profileText}>{profile.fear}</p>
                          </div>
                        </div>
                      </div>

                      <div className="arch-section">
                        <div className="arch-section-title">Дуга персонажа</div>
                        <div className={styles.arcBox}>
                          <p className={styles.arcText}>{profile.arc}</p>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="arch-section">
                    <div className="arch-section-title">
                      {isClassic ? 'Манера мови' : isAntagonists ? 'Як проявляється в сюжеті' : 'Як підтримує в сюжеті'}
                    </div>
                    <div className={styles.speechPattern}>
                      {(() => {
                        const speechKey = `${tab}-${id}`
                        const isSpeechOpen = expandedSpeech.has(speechKey)
                        const PREVIEW_LEN = 130
                        const needsToggle = arch.speechPattern.length > PREVIEW_LEN
                        const preview = needsToggle
                          ? arch.speechPattern.slice(0, PREVIEW_LEN).trimEnd() + '…'
                          : arch.speechPattern
                        return (
                          <>
                            <span style={{ whiteSpace: 'pre-line' }}>
                              {isSpeechOpen ? arch.speechPattern : preview}
                            </span>
                            {needsToggle && (
                              <button
                                className={styles.speechToggle}
                                onClick={e => toggleSpeech(speechKey, e)}
                              >
                                {isSpeechOpen ? 'Сховати ▴' : 'Читати далі ▾'}
                              </button>
                            )}
                          </>
                        )
                      })()}
                    </div>
                  </div>

                  <div className="arch-section">
                    <div className="arch-section-title">Підкласи</div>
                    <div className={styles.subclassList}>
                      {Object.entries(arch.subclasses).map(([subId, sub]) => {
                        const subEntries = isClassic ? getEntriesForSubclass(id, subId, isHeroes, allEntries) : []
                        const subKey = `${id}-${subId}`
                        const isSubExpanded = expandedSubclasses.has(subKey)
                        return (
                          <div
                            key={subId}
                            className={`${styles.subclassItem} ${isSubExpanded ? styles.subExpanded : ''}`}
                            onClick={() => toggleSubclass(subKey)}
                          >
                            <div className={styles.subclassName}>{sub.name}</div>
                            <div className={styles.subclassDesc}>{sub.description}</div>
                            {isClassic && (
                              <div className={styles.subclassCount}>{subCounts[subId] || 0} творів</div>
                            )}
                            {isSubExpanded && isClassic && (
                              <div className={styles.subclassEntries} onClick={e => e.stopPropagation()}>
                                {subEntries.length === 0 && (
                                  <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Немає прикладів</div>
                                )}
                                {subEntries.slice(0, 10).map(e => (
                                  <div key={e.id} className="example-entry" onClick={() => openModal(e.id)}>
                                    <span className={`example-type ${e.type}`}>{e.type === 'film' ? 'Фільм' : 'Книга'}</span>
                                    <span>{e.title}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {isClassic && (() => {
                    const chars = getCharactersByArchetype(id)
                    if (!chars.length) return null
                    return (
                      <div className="arch-section">
                        <div className="arch-section-title">Видатні персонажі</div>
                        <div className={styles.characterLinks}>
                          {chars.map(c => (
                            <Link
                              key={c.id}
                              to={`/characters/${c.id}`}
                              className={styles.characterLink}
                              onClick={e => e.stopPropagation()}
                            >
                              {c.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )
                  })()}

                  {!isClassic && taggedChars.length > 0 && (
                    <div className="arch-section">
                      <div className="arch-section-title">Персонажі з цим тегом</div>
                      <div className={styles.characterLinks}>
                        {taggedChars.map(c => (
                          <Link
                            key={c.id}
                            to={`/characters/${c.id}`}
                            className={styles.characterLink}
                            onClick={e => e.stopPropagation()}
                          >
                            {c.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {isClassic && (
                    <div className="arch-section">
                      <div className="arch-section-title">Приклади у творах</div>
                      <div className={styles.exampleEntries}>
                        {entries.map(e => (
                          <div key={e.id} className="example-entry" onClick={() => openModal(e.id)}>
                            <span className={`example-type ${e.type}`}>{e.type === 'film' ? 'Фільм' : 'Книга'}</span>
                            <span>{e.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          }

          const taggedCharsCount = isAntagonists
            ? getCharactersByAntagonistTag(id).length
            : isAllies
            ? getCharactersByAllyTag(id).length
            : 0

          return (
            <div
              key={id}
              className={styles.archCard}
              onClick={() => navigate(`/archetypes/${currentTab}/${id}`)}
            >
              <div className={styles.archCardHeader}>
                <span className={styles.archIcon}>{arch.icon}</span>
                <span className={styles.archName}>{arch.name}</span>
                <span className={styles.archCount}>
                  {isClassic ? count : `${taggedCharsCount} персонажів`}
                </span>
              </div>
              <p className={styles.archDesc}>{arch.description.substring(0, 120)}...</p>
              {isClassic && topMatches.length > 0 && (
                <div className={styles.archMatchPreview}>
                  <div className={styles.archMatchPreviewLabel}>Метчиться з</div>
                  {topMatches.map(([mId, mCount]) => {
                    const m = matchArchetypes[mId]
                    if (!m) return null
                    const pct = count > 0 ? Math.round(mCount / count * 100) : 0
                    return (
                      <span key={mId} className={styles.miniMatchTag}>{m.icon} {m.name} ({pct}%)</span>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
