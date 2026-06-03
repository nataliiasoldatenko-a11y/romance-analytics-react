import { useState, useCallback, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAppContext, useAllEntries } from '../../context/AppContext'
import { countTropes, getEntriesForTrope } from '../../utils/helpers'
import { TROPES } from '../../data/taxonomy'
import { TROPE_CHECKLISTS } from '../../data/tropeChecklists'
import { Trope } from '../../types'
import DonutChart from '../../components/DonutChart/DonutChart'
import TropeChecklist from '../../components/TropeChecklist/TropeChecklist'
import styles from './Tropes.module.css'

export default function Tropes() {
  const [selected, setSelected] = useState<string | null>(null)
  const { openModal } = useAppContext()
  const allEntries = useAllEntries()
  const detailRef = useRef<HTMLDivElement>(null)
  const location = useLocation()

  const tropeCounts = countTropes(allEntries)
  const sorted = Object.entries(TROPES as Record<string, Trope>).sort(
    (a, b) => (tropeCounts[b[0]] || 0) - (tropeCounts[a[0]] || 0)
  )

  const handleSelect = useCallback((id: string) => {
    setSelected(prev => prev === id ? null : id)
  }, [])

  // Auto-select trope when navigated from Modal
  useEffect(() => {
    const id = (location.state as { selectedTrope?: string } | null)?.selectedTrope
    if (id) {
      setSelected(id)
      window.history.replaceState({}, '')
    }
  }, [location.state])

  // Scroll detail into view when selected
  useEffect(() => {
    if (selected && detailRef.current) {
      requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }, [selected])

  const selectedTrope = selected ? (TROPES as Record<string, Trope>)[selected] : null
  const selectedCount = selected ? (tropeCounts[selected] || 0) : 0
  const selectedEntries = selected ? getEntriesForTrope(selected, allEntries) : []

  return (
    <div className="fade-in">
      <div className="section-header">
        <h1 className="section-title">Любовні тропи</h1>
        <p className="section-subtitle">Типові сюжетні конфлікти та патерни романтичних стосунків</p>
        <p className="page-desc">
          Троп — повторюваний сюжетний прийом, який читач підсвідомо очікує й отримує задоволення від упізнавання. Кругова діаграма показує частоту кожного тропу в базі. Клікніть на сегмент або картку — побачите опис, ключові маркери та повний список творів, де цей троп використовується.
        </p>
      </div>

      <DonutChart
        tropeCounts={tropeCounts}
        selected={selected}
        onSelect={handleSelect}
      />

      {/* ── Expanded detail panel ── */}
      {selected && selectedTrope && (
        <div ref={detailRef} className={`${styles.tropeCard} ${styles.expanded}`}>
          <button className="back-btn" onClick={() => setSelected(null)}>← Назад</button>
          <div className={styles.tropeHeader}>
            <span className={styles.tropeIcon}>{selectedTrope.icon}</span>
            <span className={styles.tropeName}>{selectedTrope.name}</span>
            <span className={styles.tropeCount}>{selectedCount} творів</span>
          </div>
          <p className={styles.tropeDesc}>{selectedTrope.description}</p>
          <div className={styles.tropeExpanded}>
            <div className="arch-section">
              <div className="arch-section-title">Ключові маркери</div>
              <div className={styles.markersList}>
                {selectedTrope.markers.map(m => <span key={m} className={styles.markerTag}>{m}</span>)}
              </div>
            </div>
            {TROPE_CHECKLISTS[selected] && (
              <div className="arch-section">
                <TropeChecklist items={TROPE_CHECKLISTS[selected]} />
              </div>
            )}
            <div className="arch-section">
              <div className="arch-section-title">Твори з цим тропом</div>
              <div className={styles.exampleEntries}>
                {selectedEntries.map(e => (
                  <div key={e.id} className="example-entry" onClick={() => openModal(e.id)}>
                    <span className={`example-type ${e.type}`}>{e.type === 'film' ? 'Фільм' : 'Книга'}</span>
                    <span>{e.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Trope grid ── */}
      <div className={styles.tropeGrid}>
        {sorted.map(([id, trope]) => {
          const count = tropeCounts[id] || 0
          if (selected === id) return null  // hide selected card (shown above as detail)
          return (
            <div
              key={id}
              className={styles.tropeCard}
              onClick={() => handleSelect(id)}
            >
              <div className={styles.tropeHeader}>
                <span className={styles.tropeIcon}>{trope.icon}</span>
                <span className={styles.tropeName}>{trope.name}</span>
                <span className={styles.tropeCount}>{count}</span>
              </div>
              <p className={styles.tropeDesc}>{trope.description.substring(0, 120)}...</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
