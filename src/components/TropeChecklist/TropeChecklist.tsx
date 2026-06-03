import { useState } from 'react'
import styles from './TropeChecklist.module.css'

interface Props {
  items: string[]
  title?: string
}

export default function TropeChecklist({ items, title = 'Обовʼязкові сцени' }: Props) {
  const [checked, setChecked] = useState<Record<number, boolean>>({})

  const toggle = (i: number) =>
    setChecked(prev => ({ ...prev, [i]: !prev[i] }))

  const doneCount = Object.values(checked).filter(Boolean).length

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <span className={styles.title}>{title}</span>
        {doneCount > 0 && (
          <span className={styles.progress}>{doneCount} / {items.length}</span>
        )}
      </div>
      <ul className={styles.list}>
        {items.map((item, i) => (
          <li
            key={i}
            className={`${styles.item} ${checked[i] ? styles.done : ''}`}
            onClick={() => toggle(i)}
          >
            <span className={styles.box}>
              {checked[i] ? '✓' : ''}
            </span>
            <span className={styles.text}>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
