import { useState, useCallback, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { Entry } from '../../types'
import { TROPES } from '../../data/taxonomy'
import { SETTINGS_META } from '../../data/settingsData'
import { Trope } from '../../types'
import { useAppContext, useAllEntries } from '../../context/AppContext'
import styles from './Settings.module.css'

const COLORS = [
  '#d63384','#6c5ce7','#e67e22','#00a67e','#3b82f6',
  '#ef4444','#f59e0b','#8b5cf6','#06b6d4','#ec4899',
  '#10b981','#f97316','#6366f1',
]

// ─── Count settings across all entries ───────────────────────────────────────

function countSettings(allEntries: Entry[]) {
  const counts: Record<string, number> = {}
  allEntries.forEach(e => {
    (e.settings || []).forEach(s => { counts[s] = (counts[s] || 0) + 1 })
  })
  return counts
}

function getTopTropesForSetting(settingId: string, allEntries: Entry[], limit = 12) {
  const tropeCounts: Record<string, number> = {}
  allEntries
    .filter(e => (e.settings || []).includes(settingId))
    .forEach(e => {
      (e.tropes || []).forEach(t => { tropeCounts[t] = (tropeCounts[t] || 0) + 1 })
    })
  return Object.entries(tropeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
}

function getEntriesForSetting(settingId: string, allEntries: Entry[]) {
  return allEntries.filter(e => (e.settings || []).includes(settingId))
}

// ─── Donut chart ──────────────────────────────────────────────────────────────

interface DonutProps {
  counts: Record<string, number>
  selected: string | null
  onSelect: (id: string) => void
}

function SettingsDonut({ counts, selected, onSelect }: DonutProps) {
  const [tooltip, setTooltip] = useState<{ visible: boolean; text: string; x: number; y: number }>({ visible: false, text: '', x: 0, y: 0 })

  const sorted = Object.entries(counts)
    .filter(([id]) => SETTINGS_META[id])
    .sort((a, b) => b[1] - a[1])
  const total = sorted.reduce((s, [, c]) => s + c, 0)

  const cx = 150, cy = 150, r = 115, sw = 50
  const circumference = 2 * Math.PI * r
  let offset = 0
  const segments: React.ReactNode[] = []
  const labels: React.ReactNode[] = []

  sorted.forEach(([id, count], i) => {
    const pct = count / total
    const pctRound = count > 0 ? Math.max(1, Math.round(pct * 100)) : 0
    const dashLen = pct * circumference
    const meta = SETTINGS_META[id]
    const color = COLORS[i % COLORS.length]
    const isSelected = selected === id
    const segOffset = offset

    segments.push(
      <circle
        key={id}
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke={color}
        strokeWidth={isSelected ? sw + 8 : sw}
        strokeDasharray={`${dashLen} ${circumference - dashLen}`}
        strokeDashoffset={-segOffset}
        style={{ cursor: 'pointer', transition: 'stroke-width 0.2s', opacity: selected && !isSelected ? 0.45 : 1 }}
        onClick={() => onSelect(id)}
        onMouseEnter={e => setTooltip({ visible: true, text: `${meta.icon} ${meta.name} — ${count} творів (${pctRound}%)`, x: e.clientX + 12, y: e.clientY - 30 })}
        onMouseLeave={() => setTooltip(t => ({ ...t, visible: false }))}
        onMouseMove={e => setTooltip(t => t.visible ? { ...t, x: e.clientX + 12, y: e.clientY - 30 } : t)}
      />
    )

    if (pctRound >= 4) {
      const midAngle = (segOffset + dashLen / 2) / circumference * 2 * Math.PI
      const lx = cx + r * Math.cos(midAngle)
      const ly = cy + r * Math.sin(midAngle)
      labels.push(
        <text key={`l-${id}`}
          x={lx} y={ly}
          textAnchor="middle" dominantBaseline="central"
          fontSize="8" fontWeight="700" fill="white"
          transform={`rotate(90 ${lx} ${ly})`}
          style={{ pointerEvents: 'none' }}
        >
          {pctRound}%
        </text>
      )
    }

    offset += dashLen
  })

  return (
    <div className={styles.donutWrap}>
      <svg width="300" height="300" viewBox="0 0 300 300" style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
        {segments}
        {labels}
      </svg>

      <div className={styles.legend}>
        {sorted.map(([id, count], i) => {
          const meta = SETTINGS_META[id]
          if (!meta) return null
          const pct = count > 0 ? Math.max(1, Math.round(count / total * 100)) : 0
          const isSelected = selected === id
          return (
            <div
              key={id}
              className={`${styles.legendItem} ${isSelected ? styles.legendItemActive : ''}`}
              onClick={() => onSelect(id)}
            >
              <span className={styles.legendDot} style={{ background: COLORS[i % COLORS.length] }} />
              <span className={styles.legendIcon}>{meta.icon}</span>
              <span className={styles.legendLabel}>{meta.name}</span>
              <span className={styles.legendCount}>{pct}%</span>
            </div>
          )
        })}
      </div>

      {tooltip.visible && (
        <div className={styles.tooltip} style={{ left: tooltip.x, top: tooltip.y }}>
          {tooltip.text}
        </div>
      )}
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Settings() {
  const [selected, setSelected] = useState<string | null>(null)
  const { openModal } = useAppContext()
  const allEntries = useAllEntries()
  const location = useLocation()
  const detailRef = useRef<HTMLDivElement>(null)

  const settingsCounts = countSettings(allEntries)

  // Auto-select setting when navigated from Modal
  useEffect(() => {
    const id = (location.state as { selectedSetting?: string } | null)?.selectedSetting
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

  const handleSelect = useCallback((id: string) => {
    setSelected(prev => prev === id ? null : id)
  }, [])

  const selectedMeta = selected ? SETTINGS_META[selected] : null
  const topTropes = selected ? getTopTropesForSetting(selected, allEntries) : []
  const entries = selected ? getEntriesForSetting(selected, allEntries) : []
  const maxTropeCount = topTropes[0]?.[1] || 1

  return (
    <div className="fade-in">
      <div className="section-header">
        <h1 className="section-title">Сеттінги</h1>
        <p className="section-subtitle">Розподіл творів по світах і атмосферах</p>
        <p className="page-desc">
          Сеттінг — це не фізичне місце, а <em>вайб</em> і контекст історії: напруга закритого кампусу, заборонений потяг корпоративного офісу, небезпека кримінального світу. Кругова діаграма показує співвідношення сеттінгів у базі. Клікніть на сегмент або картку — побачите найпопулярніші тропи для цього сеттінгу та всі твори, де він зустрічається.
        </p>
      </div>

      <SettingsDonut counts={settingsCounts} selected={selected} onSelect={handleSelect} />

      {selected && selectedMeta ? (
        <div ref={detailRef} className={styles.detail}>
          {/* ── Setting header ── */}
          <div className={styles.detailHeader}>
            <span className={styles.detailIcon}>{selectedMeta.icon}</span>
            <div>
              <div className={styles.detailName}>{selectedMeta.name}</div>
              <div className={styles.detailDesc}>{selectedMeta.description}</div>
            </div>
            <button className={styles.closeBtn} onClick={() => setSelected(null)}>✕</button>
          </div>

          <div className={styles.detailBody}>
            {/* ── Tropes ── */}
            <div className={styles.tropesCol}>
              <div className={styles.colTitle}>Топ тропів у цьому сеттінгу</div>
              {topTropes.map(([tropeId, count]) => {
                const trope = (TROPES as Record<string, Trope>)[tropeId]
                if (!trope) return null
                const barWidth = Math.round((count / maxTropeCount) * 100)
                return (
                  <div key={tropeId} className={styles.tropeRow}>
                    <div className={styles.tropeRowLabel}>
                      <span>{trope.icon}</span>
                      <span>{trope.name}</span>
                    </div>
                    <div className={styles.tropeBarWrap}>
                      <div className={styles.tropeBar} style={{ width: `${barWidth}%` }} />
                      <span className={styles.tropeBarCount}>{count}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* ── Works ── */}
            <div className={styles.worksCol}>
              <div className={styles.colTitle}>
                Твори ({entries.length})
              </div>
              <div className={styles.worksList}>
                {entries.map(e => (
                  <div key={e.id} className="example-entry" onClick={() => openModal(e.id)}>
                    <span className={`example-type ${e.type}`}>{e.type === 'film' ? 'Фільм' : 'Книга'}</span>
                    <span>{e.title}{e.year ? ` (${e.year})` : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── Settings grid when nothing selected ── */
        <div className={styles.grid}>
          {Object.entries(SETTINGS_META).map(([id, meta]) => {
            const count = settingsCounts[id] || 0
            return (
              <div key={id} className={styles.card} onClick={() => handleSelect(id)}>
                <span className={styles.cardIcon}>{meta.icon}</span>
                <span className={styles.cardName}>{meta.name}</span>
                <span className={styles.cardCount}>{count} творів</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
