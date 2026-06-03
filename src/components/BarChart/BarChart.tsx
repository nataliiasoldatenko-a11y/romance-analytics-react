import { useNavigate } from 'react-router-dom'
import styles from './BarChart.module.css'

interface BarItem {
  id: string
  label: string
  count: number
  link: string
}

interface BarChartProps {
  items: BarItem[]
}

export default function BarChart({ items }: BarChartProps) {
  const navigate = useNavigate()
  const maxCount = Math.max(...items.map(x => x.count), 1)

  return (
    <div className={styles.barChart}>
      {items.map(item => {
        const pct = Math.round(item.count / maxCount * 100)
        return (
          <div key={item.id} className={styles.barRow} onClick={() => navigate(item.link)}>
            <span className={styles.barLabel}>{item.label}</span>
            <div className={styles.barTrack}>
              <div className={styles.barFill} style={{ width: `${pct}%` }} />
            </div>
            <span className={styles.barCount}>{item.count}</span>
          </div>
        )
      })}
    </div>
  )
}
