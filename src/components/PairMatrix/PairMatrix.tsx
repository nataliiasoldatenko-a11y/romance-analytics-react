import React, { useMemo } from 'react'
import { useAllEntries } from '../../context/AppContext'
import { HERO_ARCHETYPES, HEROINE_ARCHETYPES } from '../../data/taxonomy'
import { Archetype } from '../../types'
import styles from './PairMatrix.module.css'

interface PairMatrixProps {
  selectedHero: string | null
  selectedHeroine: string | null
  onSelect: (hero: string, heroine: string) => void
}

export default function PairMatrix({ selectedHero, selectedHeroine, onSelect }: PairMatrixProps) {
  const allEntries = useAllEntries()
  const heroes = Object.entries(HERO_ARCHETYPES as Record<string, Archetype>)
  const heroines = Object.entries(HEROINE_ARCHETYPES as Record<string, Archetype>)

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    allEntries.forEach(e => {
      if (e.heroArchetype && e.heroineArchetype) {
        const key = `${e.heroArchetype}::${e.heroineArchetype}`
        map[key] = (map[key] || 0) + 1
      }
    })
    return map
  }, [allEntries])

  const maxCount = Math.max(...Object.values(counts), 1)

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.title}>Матриця пар архетипів</span>
        <span className={styles.subtitle}>Кількість творів у базі · клік — вибрати пару</span>
      </div>
      <div className={styles.scroll}>
        <div
          className={styles.grid}
          style={{ gridTemplateColumns: `160px repeat(${heroines.length}, 72px)` }}
        >
          {/* Corner */}
          <div className={styles.cornerCell}>
            <span className={styles.cornerLabel}>Герой ↓ / Героїня →</span>
          </div>

          {/* Heroine column headers */}
          {heroines.map(([id, h]) => (
            <div
              key={id}
              className={`${styles.heroineHeader} ${selectedHeroine === id ? styles.headerActive : ''}`}
            >
              <span className={styles.headerIcon}>{h.icon}</span>
              <span className={styles.headerName}>{h.name}</span>
            </div>
          ))}

          {/* Hero rows */}
          {heroes.map(([heroId, hero]) => (
            <React.Fragment key={heroId}>
              <div className={`${styles.heroHeader} ${selectedHero === heroId ? styles.headerActive : ''}`}>
                <span className={styles.headerIcon}>{hero.icon}</span>
                <span className={styles.headerName}>{hero.name}</span>
              </div>
              {heroines.map(([heroineId, heroine]) => {
                const count = counts[`${heroId}::${heroineId}`] || 0
                const intensity = count / maxCount
                const isSelected = selectedHero === heroId && selectedHeroine === heroineId
                const label = count === 1 ? 'твір' : count >= 2 && count <= 4 ? 'твори' : 'творів'
                return (
                  <div
                    key={heroineId}
                    className={[
                      styles.cell,
                      isSelected ? styles.cellSelected : '',
                      count === 0 ? styles.cellEmpty : '',
                    ].join(' ')}
                    style={{ '--intensity': intensity } as React.CSSProperties}
                    onClick={() => onSelect(heroId, heroineId)}
                    title={`${hero.name} × ${heroine.name}: ${count} ${label}`}
                  >
                    {count > 0 && <span className={styles.cellCount}>{count}</span>}
                  </div>
                )
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}
