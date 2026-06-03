import { useState, useMemo } from 'react'
import { getBeatSheet, Beat } from '../../data/beatSheets'
import { BEAT_SCENE_MAP } from '../../data/beatSceneMap'
import styles from './BeatSheet.module.css'

const ACT_LABELS: Record<string, string> = {
  act1:  'Акт I',
  act2a: 'Акт II-А',
  mid:   'Середина',
  act2b: 'Акт II-Б',
  act3:  'Акт III',
}

const ACT_ORDER = ['act1', 'act2a', 'mid', 'act2b', 'act3']

interface Props {
  tropeId: string | null | undefined
}

export default function BeatSheet({ tropeId }: Props) {
  const [open, setOpen] = useState(false)

  const beats = useMemo(() => getBeatSheet(tropeId), [tropeId])
  const sceneMap = tropeId ? (BEAT_SCENE_MAP[tropeId] ?? {}) : {}
  const totalScenes = Object.values(sceneMap).flat().length

  const groups = ACT_ORDER.map(act => ({
    act,
    label: ACT_LABELS[act],
    beats: beats.filter(b => b.act === act),
  })).filter(g => g.beats.length > 0)

  const beatCount = beats.length

  return (
    <div className={styles.wrapper}>
      <button className={styles.toggle} onClick={() => setOpen(o => !o)}>
        <span className={styles.toggleLeft}>
          <span className={styles.toggleIcon}>📋</span>
          <span className={styles.toggleTitle}>Beat Sheet</span>
          <span className={styles.toggleSub}>
            {beatCount} битів
            {totalScenes > 0 && ` · ${totalScenes} обов'язкових сцен`}
            {!tropeId && ' · загальний шаблон'}
          </span>
        </span>
        <span className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}>▾</span>
      </button>

      {open && (
        <div className={styles.body}>
          {groups.map(group => (
            <div key={group.act} className={styles.actGroup}>
              <div className={`${styles.actLabel} ${styles[`act_${group.act}`]}`}>
                {group.label}
              </div>
              <div className={styles.beatList}>
                {group.beats.map(beat => {
                  const globalIndex = beats.indexOf(beat) + 1
                  const scenes = sceneMap[beat.id] ?? []
                  return (
                    <BeatCard
                      key={beat.id}
                      beat={beat}
                      index={globalIndex}
                      act={group.act}
                      scenes={scenes}
                    />
                  )
                })}
              </div>
            </div>
          ))}

        </div>
      )}
    </div>
  )
}

function TensionBar({ level }: { level: Beat['tension'] }) {
  return (
    <div className={styles.tensionBar} title={`Напруга: ${level}/5`}>
      {[1, 2, 3, 4, 5].map(i => (
        <span
          key={i}
          className={`${styles.tensionDot} ${i <= level ? styles.tensionDotFilled : ''} ${level >= 4 && i <= level ? styles.tensionDotHot : ''}`}
        />
      ))}
    </div>
  )
}

interface BeatCardProps {
  beat: Beat
  index: number
  act: string
  scenes: string[]
}

function BeatCard({ beat, index, act, scenes }: BeatCardProps) {
  return (
    <div className={`${styles.beat} ${styles[`beat_${act}`]}`}>
      <div className={styles.beatLeft}>
        <span className={styles.beatNum}>{index}</span>
        <span className={styles.beatPos}>{beat.position}%</span>
      </div>
      <div className={styles.beatContent}>
        <div className={styles.beatName}>{beat.name}</div>
        <div className={styles.beatHint}>{beat.hint}</div>
        {scenes.length > 0 && (
          <ul className={styles.sceneList}>
            {scenes.map(scene => (
              <li key={scene} className={styles.sceneItem}>
                <span className={styles.sceneLabel}>Обов'язкова сцена:</span>
                {' '}{scene}
              </li>
            ))}
          </ul>
        )}
      </div>
      <TensionBar level={beat.tension} />
    </div>
  )
}
