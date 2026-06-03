import { useState } from 'react'
import { TROPES } from '../../data/taxonomy'
import { Trope } from '../../types'
import styles from './DonutChart.module.css'

const DONUT_COLORS = [
  '#d63384','#6c5ce7','#e67e22','#00a67e','#3b82f6',
  '#ef4444','#f59e0b','#8b5cf6','#06b6d4','#ec4899',
  '#10b981','#f97316','#6366f1','#14b8a6','#e11d48',
  '#a855f7','#0ea5e9','#84cc16','#f43f5e','#7c3aed',
  '#22d3ee','#eab308',
]

interface Props {
  tropeCounts: Record<string, number>
  selected: string | null
  onSelect: (id: string) => void
}

export default function DonutChart({ tropeCounts, selected, onSelect }: Props) {
  const [tooltip, setTooltip] = useState<{ visible: boolean; text: string; x: number; y: number }>(
    { visible: false, text: '', x: 0, y: 0 }
  )

  const sorted = Object.entries(tropeCounts)
    .filter(([id]) => (TROPES as Record<string, Trope>)[id])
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
    const trope = (TROPES as Record<string, Trope>)[id]
    const color = DONUT_COLORS[i % DONUT_COLORS.length]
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
        style={{
          cursor: 'pointer',
          transition: 'stroke-width 0.2s, opacity 0.2s',
          opacity: selected && !isSelected ? 0.4 : 1,
        }}
        onClick={() => onSelect(id)}
        onMouseEnter={e => setTooltip({ visible: true, text: `${trope.icon}  ${trope.name} — ${count} творів (${pctRound}%)`, x: e.clientX + 12, y: e.clientY - 30 })}
        onMouseLeave={() => setTooltip(t => ({ ...t, visible: false }))}
        onMouseMove={e => setTooltip(t => t.visible ? { ...t, x: e.clientX + 12, y: e.clientY - 30 } : t)}
      />
    )

    if (pctRound >= 4) {
      const midAngle = (segOffset + dashLen / 2) / circumference * 2 * Math.PI
      const lx = cx + r * Math.cos(midAngle)
      const ly = cy + r * Math.sin(midAngle)
      labels.push(
        <text
          key={`l-${id}`}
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
    <div className={styles.container}>
      <svg
        width="300" height="300" viewBox="0 0 300 300"
        style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}
      >
        {segments}
        {labels}
      </svg>

      <div className={styles.legend}>
        {sorted.map(([id, count], i) => {
          const trope = (TROPES as Record<string, Trope>)[id]
          if (!trope) return null
          const pct = count > 0 ? Math.max(1, Math.round(count / total * 100)) : 0
          const isSelected = selected === id
          return (
            <div
              key={id}
              className={`${styles.legendItem} ${isSelected ? styles.legendItemActive : ''}`}
              onClick={() => onSelect(id)}
            >
              <span className={styles.legendDot} style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              <span className={styles.legendIcon}>{trope.icon}</span>
              <span className={styles.legendLabel}>{trope.name}</span>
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
